let districts = [];
// 화면에서 고른 자치구 코드. 저장된 값이 아니라 Confirm district를 눌러야 저장된다
let selectedCode = "";

// 지금 선택에 맞게 선택 표시, 확정 버튼, 안내 문구를 바꾼다. 저장은 하지 않는다
function showSelection() {
  const select = document.getElementById("district");
  const status = document.getElementById("district-status");
  const confirmButton = document.getElementById("confirm-district");
  const selected = districts.find((d) => d.code === selectedCode);

  select.value = selected ? selected.code : "";
  document.querySelectorAll("#district-list > li").forEach((row) => {
    const isSelected = row.dataset.code === selectedCode;
    row.classList.toggle("is-selected", isSelected);
    row.querySelector("button").setAttribute("aria-pressed", String(isSelected));
  });
  // 고른 자치구가 없으면 확정 버튼을 쓸 수 없게 한다
  confirmButton.setAttribute("aria-disabled", selected ? "false" : "true");

  const saved = loadDistrict();
  if (!selected) {
    status.textContent = "Please select your district.";
  } else if (saved && saved.code === selected.code) {
    status.textContent = "Current district: " + selected.name;
  } else {
    status.textContent = "Selected: " + selected.name + ". Press Confirm district to save.";
  }
}

// 목록이나 드롭다운에서 고르면 선택 표시만 바꾸고 저장하거나 이동하지 않는다
function chooseDistrict(code) {
  selectedCode = districts.some((d) => d.code === code) ? code : "";
  showSelection();
}

// Confirm district를 눌렀을 때만 저장하고 홈으로 이동한다
function confirmDistrict(event) {
  event.preventDefault();
  const status = document.getElementById("district-status");

  const district = districts.find((d) => d.code === selectedCode);
  if (!district) {
    status.textContent = "Please select your district.";
    return;
  }

  if (!saveDistrict(district)) {
    status.textContent =
      "Could not save your district. Please check your browser settings and try again.";
    return;
  }

  window.location.href = "index.html";
}

function renderDistrictList(select, list) {
  districts.forEach((d) => {
    const option = document.createElement("option");
    option.value = d.code;
    option.textContent = d.name;
    select.appendChild(option);
  });
  select.addEventListener("change", () => chooseDistrict(select.value));

  districts.forEach((d) => {
    const item = document.createElement("li");
    item.className = "list-item";
    item.dataset.code = d.code;

    const name = document.createElement("span");
    name.className = "grow";
    name.textContent = d.name;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-secondary";
    button.textContent = "Select";
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => chooseDistrict(d.code));

    item.append(name, button);
    list.appendChild(item);
  });
}

async function renderDistrictPage() {
  const select = document.getElementById("district");
  const list = document.getElementById("district-list");
  const status = document.getElementById("district-status");
  const retry = document.getElementById("districts-retry");

  setLoadState(status, status, retry, "loading", "Loading districts...");

  try {
    districts = await whileWaking(fetchDistricts(), () =>
      setLoadState(status, status, retry, "waking", WAKING_MESSAGE)
    );
  } catch (e) {
    setLoadState(status, status, retry, "error", e.message);
    return;
  }

  // 불러오기가 끝나면 상태 모양을 지우고 평소 안내 문구로 돌아간다
  delete status.dataset.state;
  renderDistrictList(select, list);

  // 예전 가짜 코드(예: "jongno")가 저장돼 있으면 목록에 없으므로 선택 안 됨
  const saved = loadDistrict();
  const current = saved && districts.find((d) => d.code === saved.code);
  if (current) {
    // 저장된 자치구를 선택된 상태로 보여 주기만 한다
    selectedCode = current.code;
  } else if (saved) {
    // 목록에 없는 예전 값(예: "jongno")은 다른 화면에 남지 않게 지운다
    clearDistrict();
  }
  showSelection();
}

// 실패한 뒤 Try again을 누르면 다시 불러온다
document.getElementById("districts-retry").addEventListener("click", renderDistrictPage);
document.getElementById("confirm-district").addEventListener("click", confirmDistrict);

renderDistrictPage();