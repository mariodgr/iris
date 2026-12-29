# Iris

![Iris](iris.jpg)

Una rueda de color para elegir paletas. / *A colour wheel for picking palettes.*

Se elige un tono, una armonía y sale una paleta de cinco colores, de oscuro a claro.
**[Probarla / Try it](https://abantoslab.com/iris/)**

Un experimento de [Abantos Lab](https://abantoslab.com) con Claude Opus 5.6.

- **Color perceptual:** trabaja en OKLCH, donde los tonos pesan parecido a la vista.
- **Armonías:** vecinos, opuestos, opuestos abiertos, tríada, cuarteto, un solo tono y libre.
- **Cálido y frío:** la rueda está orientada con lo cálido arriba y lo frío abajo.
- **Lectura:** cada color indica si admite mejor texto negro o blanco, con su contraste WCAG.
- **Daltonismo:** simula tres formas de ver el color.
- **Sin dependencias:** un archivo JavaScript y uno CSS.

## Uso / Usage

```html
<link rel="stylesheet" href="iris.css">
<div id="iris"></div>
<script src="iris.js"></script>
```

Con `<html lang="en">` la interfaz sale en inglés. / *Set `lang="en"` for the English interface.*

Para verlo en local: `python3 -m http.server` y abrir `http://localhost:8000`.
Pruebas: `node prueba.mjs`.

## Referencias / References

- OKLab y OKLCH: Björn Ottosson, 2020.
- Simulación de daltonismo: Machado, Oliveira y Fernandes, 2009.

## Más del laboratorio / More from the lab

- [Energy converter](https://abantoslab.com/en/energy-converter/): kW and kWh turned into bulbs, homes and cities.
- [Hogarfax](https://hogarfax.com): reports on homes in Spain, built from public data on natural hazards, planning and buildings.
- [HK Protocol](https://hkprotocol.com): a text editor that records how you write, to tell human writing from automated writing.

## Licencia / License

[MIT](LICENSE). Se puede usar, modificar y publicar, conservando el aviso de autoría.
*Use it, change it and publish it, keeping the copyright notice.*
