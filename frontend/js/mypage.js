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
function showProfileError(user) {
  let note = document.getElementById("profile-error");
  if (!note) {
    note = document.createElement("p");
    note.id = "profile-error";
    note.className = "muted";
    note.setAttribute("role", "status");
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "text-btn";
    retry.textContent = "Try again";
    retry.addEventListener("click", () => loadProfile(user));
    note.append("Could not load your profile. ", retry);
    document.getElementById("user-email").after(note);
  }
  note.hidden = false;
}

// 서버 프로필을 불러온다. 인증 오류면 다시 로그인하게 하고, 그 밖의 오류면 안내를 보여준다
async function loadProfile(user) {
  const note = document.getElementById("profile-error");
  if (note) note.hidden = true;
  try {
    renderProfile(await fetchMe(), user);
  } catch (e) {
    if (e.code === "AUTH_REQUIRED" || e.code === "COMMON_401") {
      try {
        await logOut();
      } catch (ignored) {
        // 로그아웃이 실패해도 어차피 로그인 화면으로 보낸다
      }
      goToLogin();
      return;
    }
    showProfileError(user);
  }
}

// 저장 목록과 최근 검색은 다음 PR에서 연결한다. 그 전까지는 가짜 목록이 보이지 않게 숨긴다
function hideUnconnectedSections() {
  document.getElementById("saved-list").closest("section").hidden = true;
  document.getElementById("recent-list").closest("section").hidden = true;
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

async function initMyPage() {
  const user = await getCurrentUser();
  if (!user) {
    goToLogin();
    return;
  }

  hideUnconnectedSections();
  setUpLogout();

  // 서버 프로필을 못 받아도 로그인 정보로 이름과 이메일은 보여준다
  renderProfile({}, user);
  loadProfile(user);
}

initMyPage();