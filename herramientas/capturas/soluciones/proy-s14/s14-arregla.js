let boton = document.querySelector("#sumar");
let cofre = document.querySelector("#cofre");
let inventario = document.querySelector("#inventario");
let resultado = document.querySelector("#resultado");

boton.addEventListener("click", function () {
    let total = Number(cofre.value) + Number(inventario.value);
    resultado.textContent = "Tienes " + total + " esmeraldas.";
});
