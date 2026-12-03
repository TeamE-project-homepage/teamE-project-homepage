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

// 최근 검색은 다음 PR에서 연결한다. 그 전까지는 가짜 목록이 보이지 않게 숨긴다
function hideUnconnectedSections() {
  document.getElementById("recent-list").closest("section").hidden = true;
}

const BOOKMARK_ICON =
  '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v16l-5-3.5L7 20z"/></svg>';

// 저장 목록을 그린다. 비어 있으면 "Nothing saved yet"을 보여준다
function renderSavedGuides(guides) {
  const list = document.getElementById("saved-list");
  const empty = document.getElementById("saved-empty");
  document.getElementById("saved-count").textContent = guides.length;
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

function showSavedMessage(message) {
  const empty = document.getElementById("saved-empty");
  empty.querySelector("strong").textContent = message;
  empty.querySelector("p").textContent = "";
  empty.hidden = false;
}

async function loadSavedGuides() {
  try {
    renderSavedGuides(await fetchSavedGuides());
  } catch (e) {
    document.getElementById("saved-list").hidden = true;
    showSavedMessage("Could not load your saved guides. Please refresh to try again.");
  }
}

// 해제한 뒤에는 서버 목록을 다시 받아서 개수와 빈 상태까지 맞춘다
async function removeSavedGuide(itemId, button) {
  button.disabled = true;
  try {
    await unsaveGuide(itemId);
    await loadSavedGuides();
  } catch (e) {
    button.disabled = false;
    button.setAttribute("aria-label", "Could not remove. Try again");
  }
}

function setUpLogout() {
  const link = document.querySelector('main a[href="login.html"]');
  link.addEventListener("click", async (event) => {
    event.preventDefault();
    await logOut();
    // 로그아웃해도 핵심 기능은 비회원으로 계속 쓸 수 있으니 홈으로 보낸다
    window.location.href = "index.html";
  });
}

async function initMyPage() {
  const user = await getCurrentUser();
  if (!user) {
    goToLogin();
    return;
  }

  hideUnconnectedSections();
  setUpLogout();
  loadSavedGuides();

  // 서버 프로필을 못 받아도 로그인 정보로 이름과 이메일은 보여준다
  renderProfile({}, user);
  try {
    const profile = await fetchMe();
    renderProfile(profile, user);
  } catch (e) {
    // 토큰이 없거나 만료됐으면 다시 로그인하게 한다
    if (e.code === "AUTH_REQUIRED" || e.code === "COMMON_401") {
      await logOut();
      goToLogin();
    }
  }
}

initMyPage();