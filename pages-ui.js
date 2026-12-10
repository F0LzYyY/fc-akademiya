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
      group.hidden = Boolean(status && group.dataset.matchKind !== status);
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

for (const form of document.querySelectorAll(".filters")) filterCollection(form);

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
