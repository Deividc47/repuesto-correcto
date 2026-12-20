# Repuesto Correcto

Busca hasta tres capacitores en un CSV sintético. Compara palabras, sinónimos y E5 local.
Prueba «capacitor de 35» y luego «capacitor de 35 + 5 440 V ovalado».
El resultado identifica una fila. Verifica la pieza con una persona.

Con Node 22.14+ ejecuta npm ci y npm run model con conexión una vez.
Ejecuta npm start y abre http://127.0.0.1:4320. Los modos léxicos funcionan sin E5.
Para probar usa npx playwright install chromium, npm test y npm run test:ui.
npm run check requiere el modelo preparado. Salida 0 si cumple, 1 si falla y 2 si faltan datos.
Consulta docs/aceptacion.md para los resultados y docs/origen.md para las atribuciones.
