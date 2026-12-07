function filterCollection(form) {
  const scope = form.parentElement;
  const rows = Array.from(scope.querySelectorAll("[data-filter-row]"));
  if (!rows.length) {
    form.hidden = true;
    return;
  }
  const fields = Array.from(form.querySelectorAll("input[name],select[name]"));
  const groups = Array.from(scope.querySelectorAll("[data-match-kind]"));
  const empty = document.createElement("p");
  empty.className = "empty";
  empty.setAttribute("role","status");
  empty.textContent = "По выбранным фильтрам ничего не найдено.";
  form.after(empty);

  function apply(params) {
    for (const field of fields) field.value = params.get(field.name) || "";
    const filters = fields.map(field => [field.name,field.value.trim().toLocaleLowerCase("ru")]).filter(([,value]) => value);
    for (const group of groups) {
      const status = params.get("category");
      group.hidden = group.dataset.matchKind === "upcoming"
        ? status === "completed" || status === "cancelled"
        : status === "upcoming";
    }
    let visible = 0;
    for (const row of rows) {
      const match = filters.every(([name,value]) => {
        const candidate = (row.getAttribute("data-filter-" + name) || "").toLocaleLowerCase("ru");
        return name === "q" ? candidate.includes(value) : candidate === value;
      });
      row.hidden = !match;
      if (match && !row.closest("[data-match-kind][hidden]")) visible++;
    }
    empty.hidden = !filters.length || visible > 0;
  }

  form.addEventListener("submit",event => {
    event.preventDefault();
    const params = new URLSearchParams([...new FormData(form)].filter(([,value]) => value));
    const url = new URL(location.href);
    url.search = params.toString();
    history.pushState(null,"",url);
    apply(params);
  });
  window.addEventListener("popstate",() => apply(new URLSearchParams(location.search)));
  apply(new URLSearchParams(location.search));
}

function setupGallery(grid) {
  const dialog = grid.nextElementSibling;
  if (!(dialog instanceof HTMLDialogElement)) return;
  const buttons = Array.from(grid.querySelectorAll("button"));
  const photo = dialog.querySelector("img");
  const caption = dialog.querySelector(".lightbox-caption span");
  const [previous,next] = dialog.querySelectorAll(".lightbox-caption button");
  let index = 0;
  function show(i) {
    index = (i + buttons.length) % buttons.length;
    const item = buttons[index].querySelector("img");
    photo.src = item.src.replace(/-thumb\.webp$/, ".webp");
    photo.alt = item.alt;
    caption.textContent = item.alt;
  }
  buttons.forEach((button,i) => button.addEventListener("click",() => {
    show(i);
    dialog.showModal();
  }));
  previous.addEventListener("click",() => show(index - 1));
  next.addEventListener("click",() => show(index + 1));
  dialog.addEventListener("keydown",event => {
    if (event.key === "ArrowLeft") show(index - 1);
    if (event.key === "ArrowRight") show(index + 1);
  });
}

for (const form of document.querySelectorAll(".filters")) filterCollection(form);
for (const gallery of document.querySelectorAll(".gallery-grid")) setupGallery(gallery);

for (const share of document.querySelectorAll(".share")) {
  share.querySelector("button").addEventListener("click",async () => {
    const status = share.querySelector("[role=status]");
    try {
      if (navigator.share) await navigator.share({ title:document.title,url:location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        status.textContent = "Ссылка скопирована";
      }
    } catch {
      status.textContent = "Ссылку можно скопировать из адресной строки";
    }
  });
}
const viewingDialog = document.querySelector("#viewing-dialog");
if (viewingDialog instanceof HTMLDialogElement) {
  for (const link of document.querySelectorAll("[data-viewing-open]")) {
    link.addEventListener("click",event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!viewingDialog.open) viewingDialog.showModal();
    });
  }
}
