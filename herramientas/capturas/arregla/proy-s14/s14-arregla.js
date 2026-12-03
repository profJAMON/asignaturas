let boton = document.querySelector("#sumar");
let cofre = document.querySelector("#cofre");
let inventario = document.querySelector("#inventario");
let resultado = document.querySelector("#resultado");

boton.addEventListener("click", function () {
    let total = cofre + inventario.value;
    resultado.textContent = "Tienes" + total + "esmeraldas.";
});
