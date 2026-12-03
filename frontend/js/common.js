const STORAGE_KEY = "bingo.district";

function loadDistrict() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (e) {
    return null;
  }
}

function saveDistrict(district) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(district));
    return true;
  } catch (e) {
    return false;
  }
}

function clearDistrict() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    // 지우지 못해도 화면 동작에는 영향이 없다
  }
}

function renderDistrictBar() {
  const label = document.querySelector(".district-bar span");
  if (!label) return;

  const district = loadDistrict();
  label.textContent = district
    ? "District: " + district.name
    : "District: Not selected";
}

renderDistrictBar();


// 상태 칸의 모양(data-state)과 문구를 바꾼다. state는 loading, waking, error, empty 중 하나다
// 다시 시도 버튼은 error일 때만 보여준다. 모양은 components.css의 .state 규칙이 맡는다
function setLoadState(box, textElement, retryButton, state, message) {
  box.dataset.state = state;
  textElement.textContent = message;
  box.hidden = false;
  if (retryButton) retryButton.hidden = state !== "error";
}