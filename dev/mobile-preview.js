(function () {
  var select = document.getElementById("page");
  var frames = document.querySelectorAll("[data-frame]");
  var initial = new URLSearchParams(location.search).get("page");
  if (initial) select.value = initial;
  function load() {
    frames.forEach(function (f) { f.src = "../" + select.value; });
    history.replaceState(null, "", "?page=" + encodeURIComponent(select.value));
  }
  select.addEventListener("change", load);
  document.getElementById("reload").addEventListener("click", load);
  load();
})();
