# Fuentes de las skills de DiaKids

Las carpetas de la tabla corresponden a las siete skills presentes en el repositorio. La versión indicada procede del `SKILL.md` local. C

| Skill | Versión o revisión | Licencia | Por qué la elegimos y cuándo usarla | Fuente |
| --- | --- | --- | --- | --- |
| `metodo-dawfs` | SHA pendiente | MIT | Es el método obligatorio del módulo. El estudio propone y aprueba el diseño y el plan, y el agente comprueba el resultado. Se carga antes de diseñar, implementar, dividir trabajo en issues o depurar. | [IES Rafael Alberti](https://github.com/IES-Rafael-Alberti/DAWFS-26-27/tree/main/skills/metodo-dawfs) |
| `mongodb-schema-design` | 1.1.0 | Apache-2.0 | Ayuda a modelar los registros de glucosa y sus relaciones en MongoDB según consultas reales, como listar el historial por menor y rango de fechas. | [MongoDB](https://github.com/mongodb/agent-skills/tree/main/skills/mongodb-schema-design) |
| `security-best-practices` | SHA pendiente | Apache-2.0 | Guía la revisión de entradas, autenticación, permisos y protección de datos. En DiaKids, un tutor solo debe acceder a los registros de menores con los que está vinculado. | [OpenAI](https://github.com/openai/skills/tree/main/skills/.curated/security-best-practices) |
| `web-design-guidelines` | 1.1.0 | MIT, declarada por el repositorio | Ayuda a revisar formularios, foco de teclado, etiquetas y controles táctiles para que niños y tutores puedan usar la interfaz también en móvil. | [Vercel](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) |
| `webapp-testing` | SHA pendiente | Apache-2.0 | Permite probar con Playwright recorridos como guardar una medición ficticia y verla en el historial, e investigar fallos con capturas y mensajes de consola. | [Anthropic](https://github.com/anthropics/skills/tree/main/skills/webapp-testing) |
| `gh-fix-ci` | SHA pendiente | Apache-2.0 | Ayuda a diagnosticar fallos de pruebas o lint en GitHub Actions en las pull requests a `develop` y a proponer una corrección para que el estudio la apruebe. | [OpenAI](https://github.com/openai/skills/tree/main/skills/.curated/gh-fix-ci) |
| `pino` | 1.1.0 | Apache-2.0 | Guía la instrumentación de Express con logs JSON, niveles y filtrado de datos sensibles. Sirve para investigar errores o peticiones lentas sin registrar mediciones ni credenciales. | [TerminalSkills](https://github.com/TerminalSkills/skills/tree/main/skills/pino) |
