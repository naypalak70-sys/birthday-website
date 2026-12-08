"use strict";

const params = new URLSearchParams(window.location.search);
const name = params.get("name")?.trim() || "Parth";
document.querySelector("#surprise-name").textContent = name;
document.title = `Happy Birthday, ${name} ❤️`;

const particles = document.querySelector(".final-particles");
for (let index = 0; index < 22; index += 1) {
  const particle = document.createElement("span");
  particle.textContent = index % 3 ? "♡" : "✦";
  particle.style.left = `${Math.random() * 100}%`;
  particle.style.setProperty("--duration", `${13 + Math.random() * 14}s`);
  particle.style.setProperty("--delay", `${Math.random() * 14}s`);
  particle.style.fontSize = `${11 + Math.random() * 15}px`;
  particles.append(particle);
}
