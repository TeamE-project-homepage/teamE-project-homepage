function createCategoryCard(category) {
  const link = document.createElement("a");
  link.className = "card";
  link.href = "items.html?category=" + encodeURIComponent(category.id);
  link.dataset.category = category.id;

  const image = document.createElement("div");
  image.className = "card-image";
  image.textContent = "image";

  const title = document.createElement("span");
  title.className = "card-title";
  title.textContent = category.name;

  link.append(image, title);
  return link;
}

async function renderCategories() {
  const grid = document.getElementById("category-grid");
  const status = document.getElementById("categories-status");
  const text = document.getElementById("categories-status-text");
  const retry = document.getElementById("categories-retry");

  grid.replaceChildren();
  setLoadState(status, text, retry, "loading", "Loading categories...");

  let categories;
  try {
    categories = await whileWaking(fetchCategories(), () =>
      setLoadState(status, text, retry, "waking", WAKING_MESSAGE)
    );
  } catch (e) {
    setLoadState(status, text, retry, "error", e.message);
    return;
  }

  if (categories.length === 0) {
    setLoadState(status, text, retry, "empty", "No categories yet.");
    return;
  }

  status.hidden = true;
  categories.forEach((category) => {
    grid.appendChild(createCategoryCard(category));
  });
}

// 실패한 뒤 Try again을 누르면 다시 불러온다
document.getElementById("categories-retry").addEventListener("click", renderCategories);

renderCategories();