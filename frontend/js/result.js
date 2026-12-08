const NOT_CONFIRMED = "Not confirmed";

// 주소의 ?item= 값이 양의 정수일 때만 품목 번호로 인정한다
function getItemId() {
  const value = new URLSearchParams(window.location.search).get("item") || "";
  return /^[1-9][0-9]*$/.test(value) ? value : "";
}

// 요소 안을 한 줄씩 나눠서 채운다
function setLines(element, lines) {
  element.replaceChildren();
  lines.forEach((line) => {
    const row = document.createElement("div");
    row.textContent = line;
    element.appendChild(row);
  });
}

// 지역 정보 영역에 안내 문구만 보여준다 (표는 숨긴다)
// state: "empty" = 정보 없음(기본), "waking" = 서버가 깨어나는 중, "error" = 불러오기 실패(Try again 표시)
function showRulesMessage(message, state) {
  document.getElementById("district-rules").hidden = true;
  const notice = document.getElementById("district-rules-empty");
  const retry = document.getElementById("district-rules-retry");
  setLoadState(notice, notice.querySelector("p"), retry, state || "empty", message);
}

function showRulesLoading() {
  document.getElementById("district-rules").hidden = false;
  document.getElementById("district-rules-empty").hidden = true;
  ["rule-day", "rule-time", "rule-method", "rule-source"].forEach((id) => {
    document.getElementById(id).textContent = "Loading...";
  });
}

// 저장된 자치구에 id가 없으면(예전에 저장된 값) 서버 목록에서 코드로 찾아 채운다
async function loadDistrictWithId() {
  const saved = loadDistrict();
  if (!saved) return null;
  if (saved.id) return saved;

  const districts = await fetchDistricts();
  const found = districts.find((d) => d.code === saved.code);
  if (!found) {
    clearDistrict();
    renderDistrictBar();
    return null;
  }
  saveDistrict(found);
  return found;
}

// 동별 규칙은 "요일 (동 이름들)" 형태로 한 줄씩 보여준다
function areaLines(areas, field) {
  return areas.map((area) => {
    const dongs = area.dongs.map((dong) => dong.nameEn).join(", ");
    return (area[field] || NOT_CONFIRMED) + " (" + dongs + ")";
  });
}

function renderSource(element, rule) {
  element.replaceChildren();
  const label = rule.sourceName || rule.sourceUrl || NOT_CONFIRMED;
  // http나 https 주소만 링크로 연다
  if (rule.sourceUrl && /^https?:\/\//i.test(rule.sourceUrl)) {
    const link = document.createElement("a");
    link.href = rule.sourceUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label;
    element.appendChild(link);
  } else {
    element.textContent = label;
  }
}

function renderRule(rule) {
  const panel = document.getElementById("district-rules");
  const day = document.getElementById("rule-day");
  const time = document.getElementById("rule-time");

  panel.hidden = false;
  document.getElementById("district-rules-empty").hidden = true;

  // 동 단위 정보를 자치구 전체 규칙처럼 보여주지 않는다
  if (rule.areaScope === "DONG") {
    if (rule.areas && rule.areas.length > 0) {
      setLines(day, areaLines(rule.areas, "day"));
      setLines(time, areaLines(rule.areas, "time"));
    } else {
      day.textContent = NOT_CONFIRMED;
      time.textContent = NOT_CONFIRMED;
    }
  } else if (rule.areaScope === "ADDRESS") {
    day.textContent = "Depends on your address";
    time.textContent = rule.time || NOT_CONFIRMED;
  } else {
    day.textContent = rule.day || NOT_CONFIRMED;
    time.textContent = rule.time || NOT_CONFIRMED;
  }

  document.getElementById("rule-method").textContent = rule.method || NOT_CONFIRMED;
  renderSource(document.getElementById("rule-source"), rule);

  // 이전에 붙인 추가 문구를 지우고, 지역별 유의사항과 확인일을 붙인다
  panel.querySelectorAll(".rule-extra").forEach((node) => node.remove());
  const extras = [];
  if (rule.localNotes) extras.push(rule.localNotes);
  if (rule.verifiedAt) extras.push("Last verified: " + rule.verifiedAt);
  extras.forEach((text) => {
    const paragraph = document.createElement("p");
    paragraph.className = "muted rule-extra";
    paragraph.textContent = text;
    panel.appendChild(paragraph);
  });
}

// 가전(AP)과 재사용 의류(CL이면서 RECYCLABLE)는 일반 재활용품의 지역 일정을 쓰지 않는다
// 기준: docs/data/schema.md "일반 지역 규칙의 적용 대상". 품목 상세 응답의 값만으로 판단한다
function skipsDistrictRules(item) {
  if (item.categoryCode === "AP") return true;
  return item.categoryCode === "CL" && item.disposalTypeCode === "RECYCLABLE";
}

async function renderDistrictRules(item) {
  // 지역 규칙 API를 부르지 않고, 위쪽에 보여 준 품목 자체 안내(상태 문구·주의사항·단계)를 따르게 한다
  if (skipsDistrictRules(item)) {
    showRulesMessage("This item is not collected on the regular district schedule. Please follow the guidance for this item above.");
    return;
  }

  if (!item.disposalTypeId) {
    showRulesMessage("District information is not available for this item yet.");
    return;
  }

  showRulesLoading();
  // 실패한 뒤 Try again을 누르면 이 품목의 지역 정보를 다시 불러온다
  document.getElementById("district-rules-retry").onclick = () => renderDistrictRules(item);
  const showWaking = () => showRulesMessage(WAKING_MESSAGE, "waking");

  let district;
  try {
    district = await whileWaking(loadDistrictWithId(), showWaking);
  } catch (e) {
    showRulesMessage(e.message, "error");
    return;
  }
  if (!district) {
    showRulesMessage("Select your district to see the disposal schedule.");
    return;
  }

  let rule;
  try {
    rule = await whileWaking(fetchDistrictRule(district.id, item.disposalTypeId), showWaking);
  } catch (e) {
    if (e.code === "DISTRICT_404") {
      clearDistrict();
      renderDistrictBar();
      showRulesMessage("Please select your district again.");
    } else {
      showRulesMessage(e.message, "error");
    }
    return;
  }

  if (rule.status === "NO_INFO") {
    showRulesMessage("No schedule is available for this district yet. Please check with the district office.");
  } else if (rule.status === "UNSUPPORTED") {
    showRulesMessage("District information is not supported for this type of waste yet.");
  } else {
    renderRule(rule);
  }
}
// 재활용 여부에 따라 배너 문구와 색을 정한다. 색이 없어도 문구로 읽을 수 있게 한다
const STATUS_LABELS = {
  RECYCLABLE: { label: "Recyclable", state: "recyclable", page: "page-top-lime" },
  CONDITIONAL: { label: "Recyclable", state: "conditional", page: "page-top-lime" },
  NOT_RECYCLABLE: { label: "Not recyclable", state: "not-recyclable", page: "page-top-red" },
};

function renderClassification(item) {
  const type = document.getElementById("result-type");
  const status = document.getElementById("result-status");

  if (!item.disposalTypeName) {
    type.textContent = "Classification unavailable";
    status.hidden = true;
    return;
  }
  type.textContent = item.disposalTypeName;

  const look = STATUS_LABELS[item.recyclable];
  if (!look) {
    status.hidden = true;
    return;
  }
  document.body.classList.remove("page-top-lime", "page-top-red");
  document.body.classList.add(look.page);
  status.dataset.state = look.state;
  document.getElementById("result-status-label").textContent = look.label;
  document.getElementById("result-status-note").textContent = item.statusNote;
  status.hidden = false;
}

// 단계 문구의 낱말을 보고 아이콘을 고른다. 맞는 아이콘이 없으면 회색 칸으로 둔다
// 위에서부터 먼저 맞는 규칙을 쓰므로 구체적인 규칙을 앞에 둔다
const STEP_ICON_RULES = [
  ["separate", /keep it out of|keep out of/i],
  ["check", /gas/i],
  ["report", /report|pay|fee|mark the item/i],
  ["pickup", /pickup|collection|book |handover|return to a store|collection box/i],
  ["food", /food|soup|crumbs|scrape|drain/i],
  ["rinse", /rinse|empty|spray|gas|dry/i],
  ["label", /label|tape|foil|peel|personal info/i],
  ["separate", /remove|separate|tear|loose caps|out of|keep out|do not mix/i],
  ["box", /flatten|stack|crush|ball it up|scrunch|wrap|mark the item/i],
  ["recycle", /recycle|plastics|carton|cans|glass|metal/i],
  ["bin", /bag|sack|bin|put out|put in/i],
  ["check", /check|cap|keep|use /i],
];

function stepIcon(text) {
  const rule = STEP_ICON_RULES.find(([, pattern]) => pattern.test(text));
  return rule ? rule[0] : "";
}

function renderSteps(steps) {
  const list = document.getElementById("steps-list");
  const empty = document.getElementById("steps-empty");
  list.replaceChildren();

  // 다른 품목의 단계나 공통 절차를 대신 보여주지 않고, 없다는 것만 알린다
  if (steps.length === 0) {
    empty.textContent = "Step-by-step instructions are not available for this item yet.";
    empty.hidden = false;
    list.hidden = true;
    return;
  }

  steps.forEach((step) => {
    const row = document.createElement("li");
    row.className = "step";
    const image = document.createElement("div");
    image.className = "step-image";
    const icon = stepIcon(step.text);
    if (icon) image.dataset.icon = icon;
    image.setAttribute("aria-hidden", "true");
    const text = document.createElement("p");
    text.textContent = step.text;
    row.append(image, text);
    list.appendChild(row);
  });
  empty.hidden = true;
  list.hidden = false;
}

// 주의사항은 단계 목록 아래에 한 번만 붙인다
function renderCaution(caution) {
  const section = document.getElementById("steps-list").parentElement;
  section.querySelectorAll(".item-caution").forEach((node) => node.remove());
  if (!caution) return;
  const notice = document.createElement("div");
  notice.className = "notice section item-caution";
  const text = document.createElement("p");
  text.textContent = caution;
  notice.appendChild(text);
  section.appendChild(notice);
}

// 체크리스트는 이 품목의 항목만 그린다. 체크는 준비 상태만 보여주고 배출 유형은 바꾸지 않는다
function renderChecklist(item) {
  const button = document.getElementById("check-condition");
  const box = document.getElementById("checklist-items");
  const hint = document.getElementById("checklist-hint");
  box.replaceChildren();

  if (item.conditionChecks.length === 0) {
    button.hidden = true;
    return;
  }

  item.conditionChecks.forEach((check) => {
    const label = document.createElement("label");
    label.className = "check-item";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = check.id;
    label.append(input, " " + check.label);
    box.appendChild(label);
  });

  const total = item.conditionChecks.length;
  const baseHint =
    item.recyclable === "CONDITIONAL"
      ? "Recyclable only if all are checked"
      : "Get these ready before you put it out";

  // 몇 개가 남았는지 알려 준다
  function updateHint() {
    const done = box.querySelectorAll("input:checked").length;
    hint.textContent =
      done === total ? "All set. " + baseHint + "." : baseHint + " (" + done + "/" + total + " done)";
  }
  box.addEventListener("change", updateHint);
  updateHint();
  button.hidden = false;
}

// Save guide 버튼의 글자와 아이콘을 저장 상태에 맞게 바꾼다
function setSaveButton(button, saved) {
  button.dataset.saved = saved ? "true" : "false";
  button.setAttribute("aria-pressed", saved ? "true" : "false");
  button.lastChild.textContent = saved ? "Saved" : "Save guide";
  button.querySelector("svg").setAttribute("fill", saved ? "currentColor" : "none");
}

// 저장 실패 같은 안내를 버튼 바로 아래에 한 줄로 보여준다. 빈 문자열이면 지운다
function showSaveMessage(button, message) {
  let note = document.getElementById("save-guide-message");
  if (!note) {
    note = document.createElement("p");
    note.id = "save-guide-message";
    note.className = "muted";
    note.setAttribute("role", "status");
    button.after(note);
  }
  note.textContent = message;
  note.hidden = !message;
}

// 로그인한 사람은 저장·해제하고, 비회원은 로그인 후 이 품목으로 돌아오게 한다
async function setUpSaveGuide(item) {
  const button = document.getElementById("save-guide");
  const loginUrl = "login.html?next=" + encodeURIComponent("result.html?item=" + item.id);

  const user = await getCurrentUser();
  if (!user) {
    button.addEventListener("click", () => {
      window.location.href = loginUrl;
    });
    return;
  }

  // 저장 상태를 아는지 기억한다. 모르면 저장·해제하지 않고 상태 확인부터 다시 한다
  let stateKnown = false;

  // 이미 저장한 품목인지 확인한다. 확인하는 동안은 버튼을 막는다
  // 실패하면 "저장 안 됨"으로 가정하지 않고, 버튼을 Try again으로 바꿔 다시 확인하게 한다
  async function loadSavedState() {
    button.disabled = true;
    showSaveMessage(button, "");
    try {
      const guides = await fetchSavedGuides();
      setSaveButton(button, guides.some((guide) => guide.id === item.id));
      stateKnown = true;
    } catch (e) {
      if (e.code === "AUTH_REQUIRED" || e.code === "COMMON_401") {
        window.location.href = loginUrl;
        return;
      }
      stateKnown = false;
      delete button.dataset.saved;
      button.removeAttribute("aria-pressed");
      button.lastChild.textContent = "Try again";
      showSaveMessage(button, "Could not check whether this guide is saved.");
    }
    button.disabled = false;
  }

  await loadSavedState();

  button.addEventListener("click", async () => {
    if (!stateKnown) {
      await loadSavedState();
      return;
    }
    const wasSaved = button.dataset.saved === "true";
    button.disabled = true;
    showSaveMessage(button, "");
    try {
      const saved = wasSaved ? await unsaveGuide(item.id) : await saveGuide(item.id);
      setSaveButton(button, saved);
    } catch (e) {
      if (e.code === "AUTH_REQUIRED" || e.code === "COMMON_401") {
        window.location.href = loginUrl;
        return;
      }
      // 저장이 안 돼도 결과 화면은 그대로 쓸 수 있다
      showSaveMessage(button, "Could not update your saved guides. Please try again.");
    }
    button.disabled = false;
  });
}

// 검색이나 사진으로 연 결과만 최근 검색에 남긴다. 실패해도 결과 화면에는 영향이 없다
async function recordSearch(item) {
  const params = new URLSearchParams(window.location.search);
  const keyword = (params.get("q") || "").trim().slice(0, 100);
  const fromPhoto = params.get("from") === "photo";
  if (!keyword && !fromPhoto) return;

  // 새로고침해도 두 번 남지 않게 주소에서 q와 from을 지운다 (화면 이동 없이 주소만 바뀐다)
  params.delete("q");
  params.delete("from");
  history.replaceState(null, "", window.location.pathname + "?" + params.toString() + window.location.hash);

  // 비회원은 기록하지 않는다
  if (!(await getCurrentUser())) return;

  const entry = fromPhoto
    ? { searchType: "PHOTO", resultItemId: item.id }
    : { searchType: "TEXT", keyword: keyword, resultItemId: item.id };
  try {
    await saveSearchHistory(entry);
  } catch (e) {
    // 기록은 부가 기능이라 실패해도 사용자에게 알리지 않는다
  }
}

async function renderResultPage() {
  const itemName = document.getElementById("result-item");
  const type = document.getElementById("result-type");
  const status = document.getElementById("result-status");
  const checkCondition = document.getElementById("check-condition");

  // 품목을 불러오기 전에는 체크리스트 진입 버튼을 숨긴다
  checkCondition.hidden = true;

  // 품목을 못 불러왔을 때 배너에 안내를 보여주고, 거짓 상태(Recyclable 등)와 지역 정보 표는 숨긴다
  function showProblem(title, message) {
    itemName.textContent = title;
    type.textContent = message;
    status.hidden = true;
    document.getElementById("district-rules").hidden = true;
    document.getElementById("steps-list").parentElement.hidden = true;
    document.getElementById("save-guide").hidden = true;
  }

  const itemId = getItemId();
  if (!itemId) {
    showProblem("Item not found", "Please choose an item from the list.");
    return;
  }

  itemName.textContent = "Loading...";
  type.textContent = "";
  status.hidden = true;

  let item;
  try {
    // 서버가 깨어나는 중이면 기다리는 이유를 알려 준다
    item = await whileWaking(fetchItem(itemId), () => {
      type.textContent = WAKING_MESSAGE;
    });
  } catch (e) {
    if (e.code === "ITEM_404" || e.code === "COMMON_400") {
      showProblem("Item not found", "We could not find that item.");
    } else {
      showProblem("Could not load the item", e.message);
    }
    return;
  }

  document.title = item.name + " | BinGo";
  itemName.textContent = item.name;

  renderClassification(item);
  renderSteps(item.steps);
  renderCaution(item.caution);
  renderChecklist(item);
  setUpSaveGuide(item);
  recordSearch(item);

  // 지역 정보는 실패해도 품목 이름과 분류는 계속 보여준다
  renderDistrictRules(item);
}

renderResultPage();