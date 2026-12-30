# Rotisería

App para administrar rotiserías, con menú público. Un solo servidor para todos los negocios y una planilla de Google por negocio.

- `/?n=codigo`: panel del negocio (dueño y empleados)
- `/menu.html?n=codigo`: menú para pedir por la web
- `/menu.html?n=codigo&carta=1`: carta para escanear en el local
- `/tele.html?n=codigo`: pantalla para la tele del local (acostada o parada)
- `/admin.html`: alta de negocios (solo el administrador)
- Demo: agregar `?demo=1` (dueño `demo1234`, empleada `Lucía` / `lucia1234`)

## Instalación (una sola vez)

1. **GitHub:** crear el repositorio `rotiseria`, subir todos los archivos y activar Settings › Pages › Deploy from a branch › `main` / root.
2. **Apps Script:** en script.google.com crear un proyecto, pegar todo el contenido de `Codigo.txt` y guardar.
3. Elegir la función `configurar`, tocar Ejecutar y aceptar los permisos. Crea la planilla maestra.
4. Configuración del proyecto › Propiedades del script: agregar `ADMIN_CLAVE` con una clave de 12 caracteres o más. No subirla a GitHub ni compartirla.
5. Implementar › Nueva implementación › Aplicación web. Ejecutar como: **yo**. Acceso: **cualquier usuario**. Copiar la dirección que termina en `/exec`.
6. Pegar esa dirección en `config.js`, dentro de `API_URL`, y subirlo a GitHub.
7. Entrar a `/admin.html`, crear el primer negocio y pasarle su link y su clave.

Si cambia `Codigo.txt`: Implementar › Gestionar implementaciones › editar › Versión nueva. Así la dirección no cambia.

## En las planillas

Se puede mirar, ordenar y agregar columnas. No cambiar los títulos de la fila 1 ni la columna `id`. Un cambio hecho a mano tarda hasta 5 minutos en verse.

Al actualizar el script, las planillas ya creadas se completan solas con las columnas nuevas.

Letras: Lilita One, Oswald y Figtree (licencia SIL Open Font License).

Dibujos de comida: 28 son de Fluent Emoji (Microsoft, licencia MIT, ver `comida/LICENCIA-fluentui-emoji.txt`) y el resto son propios.
