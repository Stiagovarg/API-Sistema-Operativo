

# Entorno Multicontenedor de Infraestructura y Desarrollo

> **Laboratorio de Sistemas Operativos y Arquitectura de Software**  
> Despliegue orquestado sobre **Docker** en entorno **Ubuntu Nativo**, integrando servidor web, proxy inverso, API REST, base de d# API-Sistema-Operativoatos relacional, administración gráfica y análisis interactivo.

> INTEGRANTES
> Santiago grajales cardozo - 202559791;
> John Freddy hurtado valencia - 202559863;
> Santiago alfonso vargas espitia - 202559962;
---

##  Descripción General

Este proyecto implementa una infraestructura modular basada en contenedores aislados que se comunican a través de una red privada virtualizada. Su objetivo es simular un entorno de producción real donde cada capa de la aplicación (presentación, lógica de negocio, persistencia y análisis) opera de forma independiente, escalable y segura.

---

##  Arquitectura del Sistema

La solución se divide en **5 servicios principales** interconectados mediante una red interna (`red_interna`), exponiendo hacia el sistema anfitrión únicamente los puertos estrictamente necesarios:

```text
                        [ Usuario / Navegador Web ]
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         ▼                           ▼                           ▼
  Puerto :8080                Puerto :5050                Puerto :8888
┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│   web_nginx     │         │    pgadmin      │         │  jupyter_lab    │
│ (Proxy Inverso) │         │  (Gestor Web)   │         │  (Notebooks)    │
└────────┬────────┘         └────────┬────────┘         └────────┬────────┘
         │                           │                           │
         ▼                           │                           │
  Puerto :3000 (Interno)             │                           │
┌─────────────────┐                  │                           │
│    node_api     │                  │                           │
│   (API REST)    │                  │                           │
└────────┬────────┘                  │                           │
         │                           │                           │
         └───────────────────────────┼───────────────────────────┘
                                     ▼
                              Puerto :5432 (Interno) / :5433 (Externo)
                            ┌─────────────────┐
                            │   postgres_db   │
                            │ (Base de Datos) │
                            └────────┬────────┘
                                     │
                            ┌────────▼────────┐
                            │ Volumen Persist.│
                            └─────────────────┘
```

### Componentes de la Arquitectura

1. **Servidor Web y Proxy Inverso (`srv_nginx`)**
   * **Función:** Es la puerta de entrada principal al sistema (`http://localhost:8080`). Entrega la interfaz web estática inicial y redirige de manera transparente las peticiones de datos hacia el backend (`/api/`) o hacia herramientas administrativas (`/pgadmin`).
2. **Servidor de Aplicaciones Backend (`srv_node_api`)**
   * **Función:** Procesa la lógica de negocio, gestiona las consultas hacia la base de datos y expone rutas de diagnóstico, verificación de estado y monitoreo en tiempo real del consumo de recursos del sistema (CPU, memoria RAM y tiempo de actividad).
3. **Motor de Base de Datos Relacional (`srv_postgres`)**
   * **Función:** Almacena la información estructurada del laboratorio. Cuenta con comprobaciones automáticas de salud (*healthchecks*) para garantizar que esté listo antes de que la API intente conectarse, además de volúmenes persistentes para evitar la pérdida de datos al reiniciar contenedores.
4. **Administrador Gráfico de Base de Datos (`srv_pgadmin`)**
   * **Función:** Proporciona una interfaz web intuitiva (`http://localhost:5050`) para gestionar esquemas, ejecutar consultas SQL y administrar usuarios dentro de PostgreSQL sin depender de la terminal.
5. **Entorno de Ciencia de Datos y Pruebas (`srv_jupyter`)**
   * **Función:** Ofrece un espacio interactivo basado en Python (`http://localhost:8888`) para realizar análisis de datos, ejecutar scripts de prueba y conectarse directamente al motor de base de datos o a la API.

---

## Orden de Directorios

La estructura del proyecto sigue una separación clara de responsabilidades, permitiendo mantener cada servicio aislado en su propia carpeta:

```text
API-Sistema-Operativo/
├── docker-compose.yml       # Orquestador central de servicios, redes y volúmenes
├── .env                     # Variables de entorno y credenciales sensibles (no versionado)
├── .gitignore               # Reglas de exclusión para control de versiones Git
├── README.md                # Documentación general del proyecto
│
├── nginx/                   # Configuración del servidor web y proxy inverso
│   ├── default.conf         # Reglas de enrutamiento y redirección HTTP
│   └── html/                # Archivos públicos estáticos
│       └── index.html       # Portal principal de navegación del laboratorio
│
├── node-api/                # Código fuente y entorno del servidor backend
│   ├── Dockerfile           # Receta de construcción de la imagen Node.js
│   ├── package.json         # Manifiesto de dependencias y metadatos del servicio
│   └── server.js            # Lógica de endpoints, conexión a BD y monitor de recursos
│
├── jupyter/                 # Espacio de trabajo para análisis de datos
│   └── 📓 notebooks/           # Cuadernos interactivos sincronizados con el anfitrión
│
└── python/                  # Scripts auxiliares y utilidades complementarias
```

---

## 🔍 ¿Qué hace cada archivo y carpeta?

| Elemento | Propósito Principal |
| :--- | :--- |
| **`docker-compose.yml`** | Define la topología completa: qué imágenes descargar o construir, qué puertos abrir, cómo se enlazan las carpetas locales con los contenedores y el orden de arranque entre servicios. |
| **`.env`** | Centraliza contraseñas, nombres de bases de datos, usuarios y tokens de acceso. Evita exponer información confidencial dentro de los archivos de configuración. |
| **`nginx/`** | Contiene tanto la página de bienvenida (`index.html`) como las reglas de tráfico (`default.conf`) que deciden qué peticiones se responden como páginas estáticas y cuáles se delegan a Node.js o pgAdmin. |
| **`node-api/`** | Encapsula la aplicación servidor. Su `Dockerfile` empaqueta el entorno de ejecución ligero (Alpine Linux), mientras que `server.js` atiende las rutas de estado, pruebas de conexión SQL y métricas de hardware. |
| **`jupyter/notebooks/`** | Funciona como un puente bidireccional entre Ubuntu y el contenedor de Jupyter Lab; todo cuaderno creado o modificado en el navegador se guarda automáticamente en esta carpeta local. |

---

## Mapa de Puertos y Accesos

| Servicio | Contenedor | Puerto Local | Punto de Acceso |
| :--- | :--- | :---: | :--- |
| **Portal Principal (Nginx)** | `srv_nginx` | `8080` | `http://localhost:8080` |
| **Monitor de Recursos** | `srv_node_api` | `8080` *(vía proxy)* | `http://localhost:8080/api/monitor` |
| **API REST Directa** | `srv_node_api` | `3000` | `http://localhost:3000/api/status` |
| **Gestor pgAdmin 4** | `srv_pgadmin` | `5050` | `http://localhost:5050` |
| **Jupyter Lab** | `srv_jupyter` | `8888` | `http://localhost:8888` |
| **PostgreSQL (Externo)** | `srv_postgres` | `5433` | `localhost:5433` *(Interno: `postgres_db:5432`)* |

---

## Seguridad y Persistencia

* **Aislamiento de Red:** Los contenedores se comunican internamente por nombre de servicio dentro de una red puente privada, protegiendo el tráfico entre la API y la base de datos.
* **Persistencia de Datos:** Tanto los registros de PostgreSQL como la configuración de pgAdmin 4 residen en volúmenes administrados por Docker, asegurando que la información sobreviva al apagado o recreación de los contenedores.
* **Control de Recursos:** La infraestructura permite detener todos los servicios bajo demanda para liberar memoria RAM en el equipo anfitrión sin alterar el estado guardado de las bases de datos ni de los notebooks.
