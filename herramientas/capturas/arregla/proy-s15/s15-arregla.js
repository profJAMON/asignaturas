let boton = document.querySelector("#encantar");
let caja = document.querySelector("#niveles");
let mensaje = document.querySelector("#mensaje");

boton.addEventListener("click", function () {
    let niveles = Number(caja.value);

    if (niveles >= 10) {
        mensaje.textContent = "✨ Encantamiento normal";
    } else if (niveles > 30) {
        mensaje.textContent = "🌟 ¡Encantamiento máximo!";
    } else {
        mensaje.textContent = "Te faltan niveles.";
    }
});
