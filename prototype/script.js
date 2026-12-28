document.querySelectorAll(".nav-item").forEach((item) => {
  item.addEventListener("click", () => {
    document.querySelectorAll(".nav").forEach((nav) => {
      nav.querySelectorAll(".nav-item").forEach((navItem) => navItem.classList.remove("active"));
    });
    if (item.closest(".nav")) item.classList.add("active");
  });
});

document.querySelectorAll(".period-button, .text-button, .more-button").forEach((button) => {
  button.addEventListener("click", () => {
    button.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(.94)" },
        { transform: "scale(1)" }
      ],
      { duration: 180 }
    );
  });
});
