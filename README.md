# 🧹 Seleccionar y Ocultar

**Última actualización:** 27 de diciembre de 2026

UserScript para **Tampermonkey** que oculta elementos de una página con un clic. Solo funciona en los sitios que agregues.

## 📥 Instalación

1. Instala la extensión **Tampermonkey** en tu navegador.
2. **➡️ [Instalar Script](https://github.com/wernser412/Seleccionar-y-ocultar/raw/refs/heads/main/Seleccionar-y-Ocultar.user.js)**
3. Si no se ejecuta en Chrome o Edge, activa **Permitir secuencias de comandos de usuario** en los detalles de Tampermonkey.

## 🖥️ Uso

1. En el menú de Tampermonkey elige **🌐 Agregar Sitios**.
2. Escribe una dirección o pulsa **＋ Sitio actual**.
3. En los sitios agregados aparece una barra abajo a la izquierda. Empieza en pausa.
4. Pulsa **▶** y haz clic en lo que quieras ocultar.
5. Pulsa **⏸** o **Esc** para volver a navegar normalmente.

## ✨ Características

- Lo ocultado se guarda por página (dominio y ruta) y se vuelve a aplicar al recargar.
- **♻ Ocultos** permite restaurar un elemento o todos.
- Exportar e importar sitios y elementos ocultos en JSON. Importar suma, no borra.
- Interfaz aislada del diseño de la página.

## 🌐 Patrones de sitios

| Patrón | Resultado |
|---|---|
| `ejemplo.com` | El dominio y sus subdominios |
| `ejemplo.com/foro` | Solo direcciones que empiecen así |
| `ejemplo.*` | El dominio con cualquier terminación |

## ⚠ Nota

En páginas cuya estructura cambia con frecuencia, algún elemento puede volver a aparecer y habrá que ocultarlo de nuevo.
