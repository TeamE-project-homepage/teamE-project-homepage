// 로그인이 끝나면 돌아갈 화면. 다른 사이트로 튕겨 나가지 않게 우리 .html 파일만 허용한다
// 예: login.html?next=result.html%3Fitem%3D3 → result.html?item=3
function getNextPage() {
  const next = new URLSearchParams(window.location.search).get("next") || "";
  return /^[a-z-]+\.html(\?[a-z0-9=&]*)?$/i.test(next) ? next : "mypage.html";
}

function showFormMessage(id, message) {
  const element = document.getElementById(id);
  element.textContent = message;
  element.hidden = false;
}

function hideFormMessage(id) {
  document.getElementById(id).hidden = true;
}

// 요청 중에는 버튼을 막아서 두 번 눌려도 한 번만 보낸다
function setBusy(form, busy, busyText) {
  const button = form.querySelector('button[type="submit"]');
  if (busy) {
    button.dataset.label = button.textContent;
    button.textContent = busyText;
  } else if (button.dataset.label) {
    button.textContent = button.dataset.label;
  }
  button.disabled = busy;
}

function setUpSignupForm() {
  const form = document.getElementById("signup-form");
  form.addEventListener("submit", async (event) => {
    // form의 action(mypage.html)으로 바로 넘어가지 않게 막는다
    event.preventDefault();
    hideFormMessage("signup-error");

    const name = document.getElementById("signup-name").value.trim();
    const email = document.getElementById("signup-email").value.trim();
    const password = document.getElementById("signup-password").value;

    setBusy(form, true, "Creating account...");
    try {
      const result = await signUp(name, email, password);
      if (result.needsConfirmation) {
        showFormMessage("signup-error", "Check your email to confirm your account, then log in.");
        setBusy(form, false);
        return;
      }
      window.location.href = getNextPage();
    } catch (e) {
      showFormMessage("signup-error", e.message);
      setBusy(form, false);
    }
  });
}

function setUpLoginForm() {
  const form = document.getElementById("login-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideFormMessage("login-error");

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    setBusy(form, true, "Logging in...");
    try {
      await logIn(email, password);
      window.location.href = getNextPage();
    } catch (e) {
      showFormMessage("login-error", e.message);
      setBusy(form, false);
    }
  });
}

async function initLoginPage() {
  // 이미 로그인한 사람은 폼을 보여줄 필요 없이 바로 보낸다
  if (await getCurrentUser()) {
    window.location.replace(getNextPage());
    return;
  }
  setUpSignupForm();
  setUpLoginForm();
}

initLoginPage();