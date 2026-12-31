/* Sport Hub — carrera.js
   LA TARJETA DE ANDRÉS. Este trozo lo escribes tú.

   Qué recibe la función:
     carrera.nombre      "Media de Madrid"
     carrera.fecha       "2027-03-14"          (año-mes-día)
     carrera.objetivo    "Bajar de 1:35"       (puede faltar)
     hoy                 la fecha de hoy
   Qué devuelve: el texto que se pinta dentro de la tarjeta.

   Ahora mismo solo enseña el nombre. Te faltan tres pasos, de uno en uno. Después de cada
   uno guarda el archivo y recarga http://localhost:5500 para ver qué ha cambiado.

   PASO 1 · Los días que faltan. Las fechas se pueden restar, y el resultado sale en
            milésimas de segundo. Un día tiene 86400000. Debajo de «PASO 1» escribe:
                const dias = Math.round((new Date(carrera.fecha) - hoy) / 86400000);
            y añade a lo que se devuelve:
                '<div class="m-num">' + dias + ' <small>días</small></div>'

   PASO 2 · El objetivo. Añade otra línea como la del nombre, con carrera.objetivo.
            Usa la clase "m-sub", que es la letra pequeña.

   PASO 3 · Si faltan 14 días o menos, que el número salga en mostaza. Pista:
                const color = dias <= 14 ? "var(--mostaza)" : "var(--azul)";
            y en el div del número:  style="color:' + color + '"
*/
window.shTarjetaCarrera = function (carrera, hoy) {
  // PASO 1: aquí


  return '<div class="m-tit">' + carrera.nombre + '</div>';
};
