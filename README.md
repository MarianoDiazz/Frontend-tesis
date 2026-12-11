# Consultorio — Frontend

Aplicación web del **Sistema de Gestión de Consultorio Médico**, Trabajo Final Integrador de la UTN Facultad Regional Concepción.

Cubre el día a día de un consultorio ambulatorio: agenda de turnos, pacientes, historia clínica, horarios de atención de los médicos, reportes y administración de usuarios. Incluye una página de inicio pública con la información del consultorio.

> El backend (API REST) está en el repositorio [Backend-TFI](https://github.com/MarianoDiazz/Backend-TFI).

---

## Funcionalidades

**Página pública (`/inicio`)**
- Quiénes somos, misión, visión y valores.
- Especialidades, profesionales con sus días y horarios, y obras sociales. Estos datos salen de la base de datos en tiempo real.
- Recuadro "Hoy atienden", que indica qué médico está atendiendo en ese momento.
- Pedido de turno por WhatsApp a recepción, con el mensaje ya escrito.

**Sistema interno (requiere sesión)**

| Módulo | Qué permite |
|---|---|
| Hoy | Resumen del día: próximos pacientes, ocupación y turnos de la semana |
| Agenda | Lista del día ordenada por hora, con filtros por estado, buscador, marca de la hora actual, turnos atrasados y disponibilidad de cada médico para dar turno |
| Mi agenda | Vista del médico: sus turnos, el paciente que sigue y la carga de la consulta |
| Pacientes | Alta, edición, baja lógica e historia clínica completa |
| Médicos y horarios | Profesionales, especialidades y franjas de atención por día |
| Reportes | Turnos, pacientes, productividad y obras sociales, con exportación |
| Configuración | Usuarios, obras sociales, especialidades y auditoría (solo administración) |
| Asistente | Chat de ayuda que responde consultas frecuentes y lleva a la pantalla correspondiente |

**Roles:** `ADMIN`, `MEDICO` y `RECEPCIONISTA`. Cada pantalla y cada opción del menú se muestra según el rol.

**Seguridad:**
- Autenticación con JWT.
- Cuando el token vence, la sesión se cierra y se vuelve al login.
- Recuperación de contraseña por mail.

---

## Tecnologías

- **React 19** + **TypeScript**
- **Vite 8** (servidor de desarrollo y build)
- **Tailwind CSS 4**
- **React Router 7**
- **Axios** para la comunicación con la API
- **lucide-react** para los íconos
- Tipografía **Atkinson Hyperlegible**, pensada para que se lea bien

---

## Requisitos

- Node.js 20 o superior
- El [backend](https://github.com/MarianoDiazz/Backend-TFI) corriendo en `http://localhost:4000`

## Instalación y uso

```bash
git clone https://github.com/MarianoDiazz/Frontend-tesis.git
cd Frontend-tesis
npm install
npm run dev
```

La aplicación queda en **http://localhost:5173**. Vite reenvía al backend todo lo que empieza con `/api` (ver `vite.config.ts`), así que la app y la API se usan desde la misma dirección.

| Script | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Chequeo de tipos y build de producción en `dist/` |
| `npm run preview` | Sirve el build de producción |
| `npm run lint` | Análisis estático con oxlint |

### Variables de entorno

| Variable | Valor por defecto | Uso |
|---|---|---|
| `VITE_API_URL` | `/api` | URL base de la API |

### Usuario de prueba

Después de cargar los datos de demo en el backend (`npm run db:reset`):

| Rol | Email | Contraseña |
|---|---|---|
| Administración | `admin@consultorio.com` | `Admin123!` |

Las cuentas de médicos y de recepción están en `scripts/resetDb.js` del backend.

---

## Estructura

```
src/
├── api/            Cliente HTTP (token, sesión vencida, mensajes de error)
├── components/     Piezas reutilizables: agenda, modales de turno, panel de detalle, asistente, UI base
├── context/        Sesión del usuario (AuthContext) y avisos (ToastContext)
├── hooks/          useCarga: carga de datos con estado de carga y error
├── pages/          Una pantalla por archivo (Inicio, Turnos, MiAgenda, Pacientes, Reportes…)
│   └── auth/       Login, recuperar y restablecer contraseña
├── types/          Tipos compartidos con la API
├── utils/          Formato de fechas, horas y números
└── index.css       Paleta, utilidades (botones, inputs) y animaciones
```

### Personalizar la página de inicio

Los datos de contacto y los textos institucionales están al principio de `src/pages/Inicio.tsx`:

- `RECEPCION`: nombre, teléfono y número de WhatsApp de recepción.
- `CONSULTORIO`: dirección, email y horario general.
- `QUIENES_SOMOS` y `PILARES`: textos de quiénes somos, misión, visión y valores.

---

## Autor

**Mariano Diaz**, Trabajo Final Integrador, UTN Facultad Regional Concepción.
