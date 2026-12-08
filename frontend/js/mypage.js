// 로그인 안 한 사람은 로그인 화면으로 보내고, 로그인 후 다시 마이페이지로 돌아오게 한다
function goToLogin() {
  window.location.replace("login.html?next=mypage.html");
}

// 이름이 없으면 가입할 때 넣은 이름, 그것도 없으면 "there"를 쓴다
function renderProfile(profile, user) {
  const name = profile.name || user.name || "there";
  const email = profile.email || user.email;
  document.getElementById("user-name").textContent = name;
  document.getElementById("user-email").textContent = email;
}

// 프로필을 못 불러왔을 때 이메일 아래에 안내와 다시 시도 버튼을 보여준다
// 안내 문구는 상황에 따라 바뀌어서 부를 때마다 새로 넣는다
function showProfileError(user, message) {
  let note = document.getElementById("profile-error");
  if (!note) {
    note = document.createElement("p");
    note.id = "profile-error";
    note.className = "muted";
    note.setAttribute("role", "status");
    const text = document.createElement("span");
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "text-btn";
    retry.textContent = "Try again";
    retry.addEventListener("click", () => loadProfile(user));
    note.append(text, " ", retry);
    document.getElementById("user-email").after(note);
  }
  note.firstChild.textContent = message;
  note.hidden = false;
}

// 서버 프로필을 불러온다. 인증 오류면 로그아웃한 뒤 다시 로그인하게 하고, 그 밖의 오류면 안내를 보여준다
// 로그아웃이 실패하면 로그인 화면으로 보내지 않는다. 세션이 남아 있어서 로그인 화면이 다시 마이페이지로 보내면 계속 왔다 갔다 하기 때문이다
async function loadProfile(user) {
  const note = document.getElementById("profile-error");
  if (note) note.hidden = true;
  try {
    renderProfile(await fetchMe(), user);
  } catch (e) {
    if (e.code === "AUTH_REQUIRED" || e.code === "COMMON_401") {
      try {
        await logOut();
      } catch (logOutError) {
        showProfileError(user, "Your login has expired and we could not log you out. Please try again.");
        return;
      }
      goToLogin();
      return;
    }
    showProfileError(user, "Could not load your profile.");
  }
}

const BOOKMARK_ICON =
  '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v16l-5-3.5L7 20z"/></svg>';

// 저장 목록을 그린다. 비어 있으면 "Nothing saved yet"을 보여준다
function renderSavedGuides(guides) {
  const list = document.getElementById("saved-list");
  const empty = document.getElementById("saved-empty");
  document.getElementById("saved-count").textContent = guides.length;
  document.getElementById("saved-count-label").hidden = false;
  list.replaceChildren();
  list.hidden = guides.length === 0;
  empty.hidden = guides.length !== 0;

  guides.forEach((guide) => {
    const row = document.createElement("li");
    row.className = "saved-item";

    const link = document.createElement("a");
    link.className = "saved-link";
    link.href = "result.html?item=" + encodeURIComponent(guide.id);
    const thumb = document.createElement("span");
    thumb.className = "saved-thumb";
    // 품목 사진을 넣는다. 사진 스크립트가 없거나 사진이 없으면 회색 칸으로 남는다
    if (typeof showItemPhoto === "function") showItemPhoto(thumb, guide.name);
    const text = document.createElement("span");
    text.className = "saved-text";
    const name = document.createElement("strong");
    name.textContent = guide.name;
    const category = document.createElement("span");
    category.className = "muted";
    category.textContent = guide.categoryName || "";
    text.append(name, category);
    link.append(thumb, text);

    const remove = document.createElement("button");
    remove.className = "icon-btn is-saved";
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove " + guide.name + " from saved");
    remove.innerHTML = BOOKMARK_ICON;
    remove.addEventListener("click", () => removeSavedGuide(guide.id, remove));

    row.append(link, remove);
    list.appendChild(row);
  });
}

// 저장 목록을 불러온다. showLoading이 true이면(처음 열 때, 다시 시도할 때) 불러오는 동안 안내를 보여준다
// 실패하면 빈 목록과 구분되는 오류 안내와 Try again 버튼을 보여주고, 예전 목록과 개수는 숨긴다
async function loadSavedGuides(showLoading) {
  const status = document.getElementById("saved-status");
  const retry = document.getElementById("saved-retry");
  const list = document.getElementById("saved-list");
  const empty = document.getElementById("saved-empty");
  const countLabel = document.getElementById("saved-count-label");

  if (showLoading) {
    list.hidden = true;
    empty.hidden = true;
    countLabel.hidden = true;
    setLoadState(status, status, retry, "loading", "Loading your saved guides...");
  }

  try {
    const guides = await whileWaking(fetchSavedGuides(), () => {
      if (showLoading) setLoadState(status, status, retry, "waking", WAKING_MESSAGE);
    });
    status.hidden = true;
    retry.hidden = true;
    renderSavedGuides(guides);
  } catch (e) {
    list.hidden = true;
    empty.hidden = true;
    countLabel.hidden = true;
    setLoadState(status, status, retry, "error", "Could not load your saved guides. " + e.message);
  }
}

// 저장 목록 삭제가 실패하면 목록 아래에 안내와 다시 시도 버튼을 보여준다
function showSavedDeleteError(message, retryAction) {
  let box = document.getElementById("saved-delete-error");
  if (!box) {
    box = document.createElement("div");
    box.id = "saved-delete-error";
    box.className = "state";
    box.dataset.state = "error";
    box.setAttribute("role", "alert");
    const text = document.createElement("p");
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn btn-secondary state-retry";
    retry.textContent = "Try again";
    box.append(text, retry);
    document.getElementById("saved-list").after(box);
  }
  box.querySelector("p").textContent = message;
  box.querySelector("button").onclick = retryAction;
  box.hidden = false;
}

function hideSavedDeleteError() {
  const box = document.getElementById("saved-delete-error");
  if (box) box.hidden = true;
}

// 해제에 실패하면 목록과 개수는 그대로 두고 안내를 보여준다
// 성공하면 서버 목록을 다시 받아서 개수와 빈 상태까지 맞춘다
async function removeSavedGuide(itemId, button) {
  button.disabled = true;
  hideSavedDeleteError();
  try {
    await unsaveGuide(itemId);
  } catch (e) {
    button.disabled = false;
    showSavedDeleteError("Could not remove this guide. Please try again.", () =>
      removeSavedGuide(itemId, button)
    );
    return;
  }
  await loadSavedGuides(false);
}

function setUpLogout() {
  const link = document.querySelector('main a[href="login.html"]');
  link.addEventListener("click", async (event) => {
    event.preventDefault();
    try {
      await logOut();
    } catch (e) {
      // 실패하면 홈으로 가지 않고, 로그인 상태가 남아 있다는 걸 알린다
      link.textContent = "Could not log out. Try again";
      return;
    }
    // 로그아웃해도 핵심 기능은 비회원으로 계속 쓸 수 있으니 홈으로 보낸다
    window.location.href = "index.html";
  });
}

const CLOCK_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const CLOSE_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

// 글자 검색은 그 검색을 다시 하고, 사진 검색은 그때 고른 품목 결과를 연다
function recentLink(history) {
  if (history.type === "PHOTO" && history.item) {
    return { text: "Photo: " + history.item.name, href: "result.html?item=" + encodeURIComponent(history.item.id) };
  }
  return { text: history.keyword, href: "items.html?q=" + encodeURIComponent(history.keyword) };
}

function renderRecentSearches(histories) {
  const list = document.getElementById("recent-list");
  const empty = document.getElementById("recent-empty");
  const clearButton = document.getElementById("clear-recent");
  list.replaceChildren();
  list.hidden = histories.length === 0;
  empty.hidden = histories.length !== 0;
  clearButton.hidden = histories.length === 0;

  histories.forEach((history) => {
    const { text, href } = recentLink(history);
    const row = document.createElement("li");
    row.className = "recent-item";
    row.innerHTML = CLOCK_ICON;

    const link = document.createElement("a");
    link.className = "grow";
    link.href = href;
    link.textContent = text;

    const remove = document.createElement("button");
    remove.className = "icon-btn";
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove " + text + " from recent searches");
    remove.innerHTML = CLOSE_ICON;
    remove.addEventListener("click", () => removeRecentSearch(history.id, remove));

    row.append(link, remove);
    list.appendChild(row);
  });
}

// 최근 검색을 불러온다. showLoading과 실패 처리는 loadSavedGuides와 같다
async function loadRecentSearches(showLoading) {
  const status = document.getElementById("recent-status");
  const retry = document.getElementById("recent-retry");
  const list = document.getElementById("recent-list");
  const empty = document.getElementById("recent-empty");
  const clearButton = document.getElementById("clear-recent");

  if (showLoading) {
    list.hidden = true;
    empty.hidden = true;
    clearButton.hidden = true;
    setLoadState(status, status, retry, "loading", "Loading your recent searches...");
  }

  try {
    const histories = await whileWaking(fetchSearchHistories(10), () => {
      if (showLoading) setLoadState(status, status, retry, "waking", WAKING_MESSAGE);
    });
    status.hidden = true;
    retry.hidden = true;
    renderRecentSearches(histories);
  } catch (e) {
    list.hidden = true;
    empty.hidden = true;
    clearButton.hidden = true;
    setLoadState(status, status, retry, "error", "Could not load your recent searches. " + e.message);
  }
}

// 최근 검색 삭제가 실패하면 목록 아래에 안내와 다시 시도 버튼을 보여준다
// retryAction은 Try again을 눌렀을 때 다시 할 일(하나 삭제 또는 전체 삭제)이다
function showRecentError(message, retryAction) {
  let box = document.getElementById("recent-error");
  if (!box) {
    box = document.createElement("div");
    box.id = "recent-error";
    box.className = "state";
    box.dataset.state = "error";
    box.setAttribute("role", "alert");
    const text = document.createElement("p");
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn btn-secondary state-retry";
    retry.textContent = "Try again";
    box.append(text, retry);
    document.getElementById("recent-empty").after(box);
  }
  box.querySelector("p").textContent = message;
  box.querySelector("button").onclick = retryAction;
  box.hidden = false;
}

function hideRecentError() {
  const box = document.getElementById("recent-error");
  if (box) box.hidden = true;
}

async function removeRecentSearch(historyId, button) {
  button.disabled = true;
  hideRecentError();
  try {
    await deleteSearchHistory(historyId);
  } catch (e) {
    button.disabled = false;
    showRecentError("Could not remove this search. Please try again.", () =>
      removeRecentSearch(historyId, button)
    );
    return;
  }
  await loadRecentSearches();
}

function setUpClearRecent() {
  const button = document.getElementById("clear-recent");

  async function clearAll() {
    button.disabled = true;
    hideRecentError();
    try {
      await clearSearchHistories();
    } catch (e) {
      // 실패하면 목록은 그대로 두고, 안내와 다시 시도 버튼을 보여준다
      button.disabled = false;
      showRecentError("Could not clear your recent searches. Please try again.", clearAll);
      return;
    }
    button.disabled = false;
    await loadRecentSearches();
  }

  button.addEventListener("click", clearAll);
}

// 불러오기에 실패했을 때 Try again을 누르면 그 목록만 다시 불러온다
function setUpLoadRetry() {
  document.getElementById("saved-retry").addEventListener("click", () => loadSavedGuides(true));
  document.getElementById("recent-retry").addEventListener("click", () => loadRecentSearches(true));
}

async function initMyPage() {
  const user = await getCurrentUser();
  if (!user) {
    goToLogin();
    return;
  }

  setUpLogout();
  setUpLoadRetry();
  loadSavedGuides(true);
  setUpClearRecent();
  loadRecentSearches(true);

  // 서버 프로필을 못 받아도 로그인 정보로 이름과 이메일은 보여준다
  renderProfile({}, user);
  loadProfile(user);
}

initMyPage();