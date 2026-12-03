// 백엔드 요청을 한 곳에서 처리한다. 서버 주소가 바뀌면 아래 한 줄만 고치면 된다
const API_BASE_URL = "https://teame-project-homepage.onrender.com";

class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// 서버가 { success, data, error }로 감싸 보내는 응답에서 data만 꺼낸다
async function apiGet(path) {
  let response;
  try {
    response = await fetch(API_BASE_URL + path, {
      headers: { Accept: "application/json" },
    });
  } catch (e) {
    throw new ApiError("NETWORK", "Could not reach the server. Please try again.");
  }

  let body = null;
  try {
    body = await response.json();
  } catch (e) {
    body = null;
  }

  if (!response.ok || !body || body.success === false) {
    const error = body && body.error;
    throw new ApiError(
      error ? error.code : "HTTP_" + response.status,
      error ? error.message : "Something went wrong. Please try again."
    );
  }
  return body.data;
}

// 서버의 { code, nameEn }을 화면이 쓰는 { code, name } 모양으로 바꾼다
async function fetchDistricts() {
  const districts = await apiGet("/api/districts");
  return districts.map((d) => ({ id: d.districtId, code: d.code, name: d.nameEn }));
}

// 서버의 { categoryId, name }을 화면이 쓰는 { id, name }으로 바꾼다
async function fetchCategories() {
  const categories = await apiGet("/api/categories");
  return categories.map((c) => ({ id: c.categoryId, name: c.name }));
}

// 서버의 품목을 화면이 쓰는 { id, name, category }로 바꾼다
// categoryId를 넘기면 그 카테고리의 품목만, 비우면 전체 품목을 가져온다
async function fetchItems(categoryId) {
  const path = categoryId
    ? "/api/categories/" + encodeURIComponent(categoryId) + "/items"
    : "/api/items";
  const items = await apiGet(path);
  return items.map((i) => ({ id: i.itemId, name: i.name, category: i.categoryId }));
}

// 서버 검색이 한 번에 돌려줄 수 있는 최대 개수
const SEARCH_LIMIT = 50;

// 영어 이름이나 별칭으로 품목을 검색. 서버가 오타와 비슷한 이름도 찾는다.
// matchedKeyword는 어떤 별칭 때문에 검색됐는지 알려준다.(이름으로 찾았으면 빈 문자열)
async function searchItems(q) {
  const result = await apiGet(
    "/api/items/search?q=" + encodeURIComponent(q.trim()) + "&limit=" + SEARCH_LIMIT
  );
  return result.items.map((i) => ({
    id: i.itemId,
    name: i.name,
    category: i.categoryId,
    matchedKeyword: i.matchedKeyword || "",
  }));
}

// 서버의 품목 1개를 화면이 쓰는 모양으로 바꾼다. disposalTypeId는 배출 유형 번호
// recyclable은 RECYCLABLE, CONDITIONAL, NOT_RECYCLABLE 중 하나이고, 값이 없으면 빈 문자열이다
// steps는 순서대로 정렬한 준비 단계, conditionChecks는 체크리스트 항목이다
async function fetchItem(itemId) {
  const item = await apiGet("/api/items/" + encodeURIComponent(itemId));
  const steps = (item.steps || [])
    .slice()
    .sort((a, b) => a.stepOrder - b.stepOrder)
    .map((step) => ({ order: step.stepOrder, text: step.description }));
  return {
    id: item.itemId,
    name: item.name,
    category: item.categoryId,
    categoryName: item.categoryName,
    disposalTypeId: item.disposalTypeId,
    disposalTypeName: item.disposalTypeName || "",
    recyclable: item.recyclable || "",
    statusNote: item.statusNote || "",
    caution: item.caution || "",
    steps: steps,
    conditionChecks: (item.conditionChecks || []).map((check) => ({
      id: check.conditionId,
      label: check.label,
    })),
  };
}

// 자치구와 배출 유형에 맞는 배출 규칙을 가져온다
// status는 AVAILABLE, PARTIAL, NO_INFO, UNSUPPORTED 중 하나이고, areaScope는 DISTRICT, DONG, ADDRESS 중 하나
async function fetchDistrictRule(districtId, disposalTypeId) {
  return apiGet(
    "/api/districts/" +
      encodeURIComponent(districtId) +
      "/rules?disposalTypeId=" +
      encodeURIComponent(disposalTypeId)
  );
}

// 사진 1장을 서버에 보내 품목 후보를 받는다. 서버는 JPEG/PNG만, 10 MiB까지 받는다
// matched가 false이면 에러가 아니라 "후보 없음"이고 이때 candidates는 빈 배열이다
async function recognizePhoto(file) {
  const formData = new FormData();
  formData.append("file", file);

  let response;
  try {
    // Content-Type은 직접 쓰지 않는다. 브라우저가 multipart 경계값까지 알아서 붙여 준다
    response = await fetch(API_BASE_URL + "/api/recognitions", {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
    });
  } catch (e) {
    throw new ApiError("NETWORK", "Could not reach the server. Please try again.");
  }

  let body = null;
  try {
    body = await response.json();
  } catch (e) {
    body = null;
  }

  if (!response.ok || !body || body.success === false) {
    const error = body && body.error;
    throw new ApiError(
      error ? error.code : "HTTP_" + response.status,
      error ? error.message : "Something went wrong. Please try again."
    );
  }

  const data = body.data;
  return {
    matched: data.matched === true,
    candidates: (data.candidates || []).map((item) => ({
      id: item.itemId,
      name: item.name,
      category: item.categoryId,
      categoryName: item.categoryName,
    })),
  };
}

// 로그인이 필요한 API를 부른다. Supabase 토큰을 Authorization 헤더에 붙여 보낸다
// auth.js의 getAccessToken을 쓰므로, 이 함수를 쓰는 페이지는 auth.js도 불러와야 한다
// method는 "GET", "POST", "PUT", "DELETE" 중 하나이고, body가 있으면 JSON으로 보낸다
async function apiAuthRequest(method, path, body) {
  const token = await getAccessToken();
  if (!token) {
    throw new ApiError("AUTH_REQUIRED", "Please log in first.");
  }

  const headers = {
    Accept: "application/json",
    Authorization: "Bearer " + token,
  };
  const options = { method: method, headers: headers };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(API_BASE_URL + path, options);
  } catch (e) {
    throw new ApiError("NETWORK", "Could not reach the server. Please try again.");
  }

  let result = null;
  try {
    result = await response.json();
  } catch (e) {
    result = null;
  }

  if (!response.ok || !result || result.success === false) {
    const error = result && result.error;
    throw new ApiError(
      error ? error.code : "HTTP_" + response.status,
      error ? error.message : "Something went wrong. Please try again."
    );
  }
  return result.data;
}

// 로그인한 사용자의 프로필. name은 비어 있을 수 있다
async function fetchMe() {
  const me = await apiAuthRequest("GET", "/api/me");
  return {
    email: me.email || "",
    name: me.name || "",
  };
}

// 로그인한 사용자가 저장한 가이드 목록. 최근에 저장한 순서다
async function fetchSavedGuides() {
  const guides = await apiAuthRequest("GET", "/api/me/saved-guides");
  return guides.map((guide) => ({
    id: guide.item.itemId,
    name: guide.item.name,
    category: guide.item.categoryId,
    categoryName: guide.item.categoryName,
    savedAt: guide.savedAt,
  }));
}

// 가이드를 저장한다. 이미 저장한 품목이어도 한 건만 남는다
async function saveGuide(itemId) {
  const result = await apiAuthRequest("PUT", "/api/me/saved-guides/" + encodeURIComponent(itemId));
  return result.saved === true;
}

// 저장을 해제한다. 저장하지 않은 품목이어도 성공으로 처리된다
async function unsaveGuide(itemId) {
  const result = await apiAuthRequest("DELETE", "/api/me/saved-guides/" + encodeURIComponent(itemId));
  return result.saved === true;
}

// 최근 검색 목록. 최신 순이다. 사진 검색은 keyword가 없고 item만 있다
async function fetchSearchHistories(limit) {
  const histories = await apiAuthRequest(
    "GET",
    "/api/me/search-histories?limit=" + encodeURIComponent(limit || 10)
  );
  return histories.map((history) => ({
    id: history.historyId,
    type: history.searchType,
    keyword: history.keyword || "",
    item: history.resultItem
      ? { id: history.resultItem.itemId, name: history.resultItem.name }
      : null,
    searchedAt: history.searchedAt,
  }));
}

// 검색 기록 1건을 남긴다
// 글자 검색: { searchType: "TEXT", keyword, resultItemId }
// 사진 검색: { searchType: "PHOTO", resultItemId } (keyword는 보내면 안 된다)
async function saveSearchHistory(entry) {
  return apiAuthRequest("POST", "/api/me/search-histories", entry);
}

async function deleteSearchHistory(historyId) {
  await apiAuthRequest("DELETE", "/api/me/search-histories/" + encodeURIComponent(historyId));
}

async function clearSearchHistories() {
  await apiAuthRequest("DELETE", "/api/me/search-histories");
}