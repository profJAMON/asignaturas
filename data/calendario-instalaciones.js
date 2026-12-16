/* ============================================================
   Calendario de ritmo — Instalación y mantenimiento de redes
   ============================================================

   Para qué
   --------
   Carles da esta asignatura a dos grupos con horarios muy distintos
   (1r: 5h/semana, martes+viernes · 2n: 8h/semana, lunes+martes+
   miércoles+viernes), así que a cada grupo le toca cada unidad y
   cada sesión en fechas distintas aunque el contenido es el mismo.
   Este archivo es la ÚNICA fuente de esas fechas: ni las sesiones ni
   el curso.json las llevan dentro, para no tener que tocar 20+
   archivos cada vez que el ritmo real se desvía del calculado.

   Quién lo usa
   ------------
   js/calendario.js lee este objeto para:
   - pintar una fecha junto a cada sesión en la barra lateral y en la
     propia sesión ("fecha prevista de inicio"),
   - construir la página calendario.html con la planificación completa.

   Sobre los exámenes (18/09/2026)
   --------------------------------
   Cada unidad tiene su propio examen (menos cableado estructurado) y
   ESE examen ya está incluido dentro de las horas de la unidad (las
   18h de UT1 ya cuentan con su examen: no se resta tiempo aparte).
   Lo que SÍ es aparte es el "examen-final" (comprensivo, al final de
   todo): se ha añadido como una unidad más de 2h, sin sesiones, al
   final de la lista. Con esto, 1r pasa de +1h de margen a -1h (casi
   exacto, un pequeño recorte lo absorbe sin problema) y 2n empeora de
   -6/-10h a -8/-12h de déficit según la fecha de fin que se use.

   Los "titulo" de sesión de prevencion-riesgos y antes-de-empezar son
   provisionales (esas unidades aún no están publicadas en el sitio):
   revísalos contra el título real cuando se publiquen.

   Cómo se ha calculado
   ---------------------
   Horas de la "ESTRUCTURA ACORDADA" (ver claude/auditoria-material-redes.md
   en el proyecto), repartidas entre los días de clase reales de cada
   grupo según el calendario escolar de les Illes Balears 2026-2027
   (con los festius propios del centro que se creían entonces: 13 oct, 7 dic,
   2 mar; los buenos, desde el 13/10/2026: 7 dic, 2 mar y 3 may) y
   descontando vacaciones de Nadal y Pasqua. Detalle completo, con las
   asunciones y el contraste contra las evaluaciones reales, en
   claude/calendario-1r-2n.md (proyecto "Instalaciones").

   17/10/2026: la UT1 gana una sesión (S8 nueva, «Subredes de clase C,
   paso a paso»; la antigua S8 pasa a ser la S9) y pasa de 18 a 20 h;
   la UT7 baja de 18 a 16 h (la clase C ya se ve en la UT1). Solo se han
   corrido las fechas de las sesiones de la UT1 (DHCP y repaso caen el
   mismo día): el resto se recalcula cuando se rehaga el calendario.

   22/10/2026: 1r cambia el martes 27/10 (Instalaciones) por el jueves
   29/10 (examen de Operaciones). Las sesiones 1 y 2 de la UT2 de 1r
   pasan del 27/10 al 29/10; el resto no cambia. 2n no se toca.

   16/11/2026: 2n va por la UT3 S2 (Topologías: bus y anillo) el lunes
   16/11 (estaba prevista el 30/10). Se han corrido 9 días de clase de 2n
   todas sus fechas desde la UT3 S2 hasta el final, sin cambiar el reparto
   de horas; la UT3 S1 se ha puesto el viernes 13/11. Decisión de Carles:
   solo recalcular, sin recortar todavía. Con este ritmo 2n NO llega: las
   fechas que pasan del 22/02/2027 (examen final) se ven a propósito.
   1r no se toca.

   20/11/2026: la sesión «Herramientas del cable de cobre»
   (inst-u3-herramientas) pasa de la UT3 (era la S11) a la UT8, justo
   antes del taller del latiguillo (S4), para verla justo antes de usar
   las herramientas. Cae el mismo día que el taller del latiguillo en
   los dos grupos (en 2n, las dos en las 2 h de ese día; decisión de
   Carles). La UT3 queda con 12 sesiones y la UT8 con 13. No se han
   corrido las demás fechas.

   Cómo actualizar
   ---------------
   Si el ritmo real se retrasa o adelanta respecto a esto: edita las
   fechas de la unidad afectada (y de las que vengan después, si el
   desfase se arrastra) o pide que se recalcule con las fechas reales.
   "fin": null en las últimas unidades para 2n significa que, con el
   calendario actual, esas unidades NO caben en el curso de 2n — ver
   la nota en claude/calendario-1r-2n.md sobre recortar UT9 para ese
   grupo.
   ============================================================ */
const CALENDARIO_INSTALACIONES = {
  "grupos": [
    {
      "id": "1r",
      "nombre": "1r"
    },
    {
      "id": "2n",
      "nombre": "2n"
    }
  ],
  "actualizado": "2026-11-20",
  "unidades": [
    {
      "id": "antes-de-empezar",
      "titulo": "Antes de empezar",
      "horas": 1,
      "sesiones": [
        "inst-formas-de-evaluar"
      ],
      "fechas": {
        "1r": {
          "inicio": "2026-09-22",
          "fin": "2026-09-22"
        },
        "2n": {
          "inicio": "2026-09-21",
          "fin": "2026-09-21"
        }
      }
    },
    {
      "id": "evaluacion-inicial",
      "titulo": "Unidad 0. Evaluación inicial",
      "horas": 3,
      "sesiones": [
        "inst-u0-de-que-va-el-modulo",
        "inst-u0-prueba-inicial"
      ],
      "fechas": {
        "1r": {
          "inicio": "2026-09-22",
          "fin": "2026-09-25"
        },
        "2n": {
          "inicio": "2026-09-21",
          "fin": "2026-09-22"
        }
      }
    },
    {
      "id": "introduccion-redes",
      "titulo": "Unidad 1. Introducción a las redes",
      "horas": 20,
      "sesiones": [
        "inst-u1-comunicacion",
        "inst-u1-binario",
        "inst-u1-unidades",
        "inst-u1-que-es-una-red",
        "inst-u1-osi",
        "inst-u1-mac",
        "inst-u1-ip",
        "inst-u1-subredes-metodo",
        "inst-u1-subredes",
        "inst-u1-dhcp-comandos",
        "inst-u1-repaso"
      ],
      "fechas": {
        "1r": {
          "inicio": "2026-09-25",
          "fin": "2026-10-23"
        },
        "2n": {
          "inicio": "2026-09-23",
          "fin": "2026-10-07"
        }
      }
    },
    {
      "id": "prevencion-riesgos",
      "titulo": "Unidad 2. Prevención de riesgos laborales",
      "horas": 18,
      "sesiones": [
        "inst-u2-trabajo-y-salud",
        "inst-u2-siniestralidad",
        "inst-u2-evaluacion-riesgos",
        "inst-u2-lugar-de-trabajo",
        "inst-u2-riesgo-electrico-incendios",
        "inst-u2-carga-fisica-y-pvd",
        "inst-u2-riesgos-psicosociales",
        "inst-u2-epi-y-senalizacion",
        "inst-u2-raee",
        "inst-u2-repaso"
      ],
      "fechas": {
        "1r": {
          "inicio": "2026-10-29",
          "fin": "2026-11-17"
        },
        "2n": {
          "inicio": "2026-10-09",
          "fin": "2026-10-27"
        }
      }
    },
    {
      "id": "medios-cobre",
      "titulo": "Unidad 3. Medios de transmisión: cobre",
      "horas": 30,
      "sesiones": [
        "inst-u3-medios",
        "inst-u3-topologias-bus-anillo",
        "inst-u3-topologias-estrella-malla",
        "inst-u3-mapa-de-red",
        "inst-u3-par-trenzado",
        "inst-u3-categorias-ethernet",
        "inst-u3-conectores",
        "inst-u3-t568",
        "inst-u3-directo-cruzado",
        "inst-u3-tarjeta-y-enlace",
        "inst-u3-coaxial",
        "inst-u3-repaso"
      ],
      "fechas": {
        "1r": {
          "inicio": "2026-11-20",
          "fin": "2027-01-19"
        },
        "2n": {
          "inicio": "2026-11-13",
          "fin": "2026-12-11"
        }
      }
    },
    {
      "id": "fibra-optica",
      "titulo": "Unidad 4. Fibra óptica",
      "horas": 10,
      "sesiones": [
        "inst-u4-que-es-la-fibra",
        "inst-u4-monomodo-multimodo",
        "inst-u4-conectores-empalmes",
        "inst-u4-empalmes-equipos",
        "inst-u4-perdidas-y-medidas",
        "inst-u4-aparatos-medida",
        "inst-u4-hoja-practica",
        "inst-u4-repaso"
      ],
      "fechas": {
        "1r": {
          "inicio": "2027-01-19",
          "fin": "2027-02-02"
        },
        "2n": {
          "inicio": "2026-12-14",
          "fin": "2026-12-22"
        }
      }
    },
    {
      "id": "sistemas-inalambricos",
      "titulo": "Unidad 5. Sistemas inalámbricos",
      "horas": 20,
      "sesiones": [
        "inst-u5-acceso-internet",
        "inst-u5-ondas",
        "inst-u5-alcance",
        "inst-u5-bandas",
        "inst-u5-estandares",
        "inst-u5-seguridad",
        "inst-u5-punto-acceso",
        "inst-u5-repetidores",
        "inst-u5-repaso"
      ],
      "fechas": {
        "1r": {
          "inicio": "2027-02-02",
          "fin": "2027-03-09"
        },
        "2n": {
          "inicio": "2026-12-22",
          "fin": "2027-01-22"
        }
      }
    },
    {
      "id": "dispositivos-interconexion",
      "titulo": "Unidad 6. Dispositivos de interconexión",
      "horas": 24,
      "sesiones": [
        "inst-u6-electronica-red",
        "inst-u6-hub",
        "inst-u6-switch",
        "inst-u6-tabla-mac",
        "inst-u6-switches",
        "inst-u6-dominios",
        "inst-u6-dominios-practica",
        "inst-u6-router",
        "inst-u6-seguridad",
        "inst-u6-punta-a-punta",
        "inst-u6-repaso"
      ],
      "fechas": {
        "1r": {
          "inicio": "2027-03-09",
          "fin": "2027-04-20"
        },
        "2n": {
          "inicio": "2027-01-25",
          "fin": "2027-02-12"
        }
      }
    },
    {
      "id": "subredes",
      "titulo": "Unidad 7. Direccionamiento y subredes",
      "horas": 16,
      "sesiones": [
        "inst-u7-de-c-a-b",
        "inst-u7-mascara-b",
        "inst-u7-salto-tercero",
        "inst-u7-salto-cuarto",
        "inst-u7-primera-segunda",
        "inst-u7-puedo-dar-ip",
        "inst-u7-caso-empresa",
        "inst-u7-repaso"
      ],
      "fechas": {
        "1r": {
          "inicio": "2027-04-20",
          "fin": "2027-05-14"
        },
        "2n": {
          "inicio": "2027-02-15",
          "fin": "2027-03-05"
        }
      }
    },
    {
      "id": "cableado-estructurado",
      "titulo": "Unidades 8 y 9. Cableado estructurado y montaje de la red",
      "horas": "1r: 24 · 2n: 14",
      "sesiones": [
        "inst-u8-que-es",
        "inst-u8-canalizaciones",
        "inst-u8-armario",
        "inst-u3-herramientas",
        "inst-u3-taller-latiguillo",
        "inst-u3-taller-cruzado-averias",
        "inst-u8-taller-toma-panel",
        "inst-u8-plano",
        "inst-u8-taller-canaleta",
        "inst-u8-taller-switches",
        "inst-u9-oficina-diseno",
        "inst-u9-oficina-montaje",
        "inst-u9-oficina-entrega"
      ],
      "fechas": {
        "1r": {
          "inicio": "2027-05-18",
          "fin": "2027-06-15"
        },
        "2n": {
          "inicio": "2027-03-08",
          "fin": "2027-03-17"
        }
      }
    },
    {
      "id": "examen-final",
      "titulo": "Examen final",
      "horas": 2,
      "sesiones": [],
      "fechas": {
        "1r": {
          "inicio": "2027-06-18",
          "fin": null
        },
        "2n": {
          "inicio": null,
          "fin": null
        }
      }
    }
  ],
  "sesiones": {
    "inst-formas-de-evaluar": {
      "titulo": "Formas de evaluar",
      "unidad": "antes-de-empezar",
      "1r": "2026-09-22",
      "2n": "2026-09-21"
    },
    "inst-u0-de-que-va-el-modulo": {
      "titulo": "Sesión 1 — De qué va este módulo",
      "unidad": "evaluacion-inicial",
      "1r": "2026-09-22",
      "2n": "2026-09-21"
    },
    "inst-u0-prueba-inicial": {
      "titulo": "Sesión 2 — La prueba inicial",
      "unidad": "evaluacion-inicial",
      "1r": "2026-09-22",
      "2n": "2026-09-22"
    },
    "inst-u1-comunicacion": {
      "titulo": "Sesión 1 — Comunicación, ruido y protocolos",
      "unidad": "introduccion-redes",
      "1r": "2026-09-25",
      "2n": "2026-09-23"
    },
    "inst-u1-binario": {
      "titulo": "Sesión 2 — El sistema binario",
      "unidad": "introduccion-redes",
      "1r": "2026-09-29",
      "2n": "2026-09-23"
    },
    "inst-u1-unidades": {
      "titulo": "Sesión 3 — Unidades de medida de la información",
      "unidad": "introduccion-redes",
      "1r": "2026-09-29",
      "2n": "2026-09-25"
    },
    "inst-u1-que-es-una-red": {
      "titulo": "Sesión 4 — Qué es una red y de qué está hecha",
      "unidad": "introduccion-redes",
      "1r": "2026-10-02",
      "2n": "2026-09-28"
    },
    "inst-u1-osi": {
      "titulo": "Sesión 5 — Protocolos y el modelo OSI",
      "unidad": "introduccion-redes",
      "1r": "2026-10-06",
      "2n": "2026-09-29"
    },
    "inst-u1-mac": {
      "titulo": "Sesión 6 — La dirección MAC",
      "unidad": "introduccion-redes",
      "1r": "2026-10-09",
      "2n": "2026-09-30"
    },
    "inst-u1-ip": {
      "titulo": "Sesión 7 — La dirección IP, las clases y la máscara",
      "unidad": "introduccion-redes",
      "1r": "2026-10-09",
      "2n": "2026-10-02"
    },
    "inst-u1-subredes-metodo": {
      "titulo": "Sesión 8 — Subredes de clase C, paso a paso",
      "unidad": "introduccion-redes",
      "1r": "2026-10-16",
      "2n": "2026-10-05"
    },
    "inst-u1-subredes": {
      "titulo": "Sesión 9 — Las subredes por dentro",
      "unidad": "introduccion-redes",
      "1r": "2026-10-20",
      "2n": "2026-10-06"
    },
    "inst-u1-dhcp-comandos": {
      "titulo": "Sesión 10 — IPv6, DHCP y los comandos de red",
      "unidad": "introduccion-redes",
      "1r": "2026-10-23",
      "2n": "2026-10-07"
    },
    "inst-u1-repaso": {
      "titulo": "Sesión 11 — Repaso de la unidad",
      "unidad": "introduccion-redes",
      "1r": "2026-10-23",
      "2n": "2026-10-07"
    },
    "inst-u2-trabajo-y-salud": {
      "titulo": "Sesión 1 — Trabajo y salud",
      "unidad": "prevencion-riesgos",
      "1r": "2026-10-29",
      "2n": "2026-10-09"
    },
    "inst-u2-siniestralidad": {
      "titulo": "Sesión 2 — Siniestralidad",
      "unidad": "prevencion-riesgos",
      "1r": "2026-10-29",
      "2n": "2026-10-09"
    },
    "inst-u2-evaluacion-riesgos": {
      "titulo": "Sesión 3 — Evaluación de riesgos",
      "unidad": "prevencion-riesgos",
      "1r": "2026-10-30",
      "2n": "2026-10-14"
    },
    "inst-u2-lugar-de-trabajo": {
      "titulo": "Sesión 4 — El lugar de trabajo",
      "unidad": "prevencion-riesgos",
      "1r": "2026-11-03",
      "2n": "2026-10-16"
    },
    "inst-u2-riesgo-electrico-incendios": {
      "titulo": "Sesión 5 — Riesgo eléctrico e incendios",
      "unidad": "prevencion-riesgos",
      "1r": "2026-11-03",
      "2n": "2026-10-19"
    },
    "inst-u2-carga-fisica-y-pvd": {
      "titulo": "Sesión 6 — Carga física y pantallas de visualización",
      "unidad": "prevencion-riesgos",
      "1r": "2026-11-06",
      "2n": "2026-10-20"
    },
    "inst-u2-riesgos-psicosociales": {
      "titulo": "Sesión 7 — Riesgos psicosociales",
      "unidad": "prevencion-riesgos",
      "1r": "2026-11-10",
      "2n": "2026-10-21"
    },
    "inst-u2-epi-y-senalizacion": {
      "titulo": "Sesión 8 — EPI y señalización",
      "unidad": "prevencion-riesgos",
      "1r": "2026-11-10",
      "2n": "2026-10-23"
    },
    "inst-u2-raee": {
      "titulo": "Sesión 9 — RAEE: residuos electrónicos",
      "unidad": "prevencion-riesgos",
      "1r": "2026-11-13",
      "2n": "2026-10-26"
    },
    "inst-u2-repaso": {
      "titulo": "Sesión 10 — Repaso y banco de preguntas",
      "unidad": "prevencion-riesgos",
      "1r": "2026-11-17",
      "2n": "2026-10-27"
    },
    "inst-u3-medios": {
      "titulo": "Sesión 1 — Los medios de transmisión",
      "unidad": "medios-cobre",
      "1r": "2026-11-20",
      "2n": "2026-11-13"
    },
    "inst-u3-topologias-bus-anillo": {
      "titulo": "Sesión 2 — Topologías (I): punto a punto, bus y anillo",
      "unidad": "medios-cobre",
      "1r": "2026-11-24",
      "2n": "2026-11-16"
    },
    "inst-u3-topologias-estrella-malla": {
      "titulo": "Sesión 3 — Topologías (II): estrella, árbol y malla",
      "unidad": "medios-cobre",
      "1r": "2026-11-24",
      "2n": "2026-11-17"
    },
    "inst-u3-mapa-de-red": {
      "titulo": "Sesión 4 — El mapa de la red",
      "unidad": "medios-cobre",
      "1r": "2026-11-27",
      "2n": "2026-11-18"
    },
    "inst-u3-par-trenzado": {
      "titulo": "Sesión 5 — El cable de par trenzado",
      "unidad": "medios-cobre",
      "1r": "2026-12-01",
      "2n": "2026-11-20"
    },
    "inst-u3-categorias-ethernet": {
      "titulo": "Sesión 6 — Categorías del cable y Ethernet",
      "unidad": "medios-cobre",
      "1r": "2026-12-04",
      "2n": "2026-11-23"
    },
    "inst-u3-conectores": {
      "titulo": "Sesión 7 — Conectores RJ, rosetas y latiguillos",
      "unidad": "medios-cobre",
      "1r": "2026-12-11",
      "2n": "2026-11-24"
    },
    "inst-u3-t568": {
      "titulo": "Sesión 8 — Las terminaciones T568A y T568B",
      "unidad": "medios-cobre",
      "1r": "2026-12-15",
      "2n": "2026-11-25"
    },
    "inst-u3-directo-cruzado": {
      "titulo": "Sesión 9 — Cable directo y cable cruzado",
      "unidad": "medios-cobre",
      "1r": "2026-12-15",
      "2n": "2026-11-27"
    },
    "inst-u3-tarjeta-y-enlace": {
      "titulo": "Sesión 10 — La tarjeta de red y el enlace",
      "unidad": "medios-cobre",
      "1r": "2026-12-18",
      "2n": "2026-11-30"
    },
    "inst-u3-coaxial": {
      "titulo": "Sesión 11 — El cable coaxial",
      "unidad": "medios-cobre",
      "1r": "2027-01-12",
      "2n": "2026-12-09"
    },
    "inst-u3-repaso": {
      "titulo": "Sesión 12 — Repaso de la unidad",
      "unidad": "medios-cobre",
      "1r": "2027-01-15",
      "2n": "2026-12-11"
    },
    "inst-u4-que-es-la-fibra": {
      "titulo": "Sesión 1 — Qué es la fibra óptica",
      "unidad": "fibra-optica",
      "1r": "2027-01-19",
      "2n": "2026-12-14"
    },
    "inst-u4-monomodo-multimodo": {
      "titulo": "Sesión 2 — Monomodo y multimodo",
      "unidad": "fibra-optica",
      "1r": "2027-01-19",
      "2n": "2026-12-14"
    },
    "inst-u4-conectores-empalmes": {
      "titulo": "Sesión 3 — Conectores de fibra",
      "unidad": "fibra-optica",
      "1r": "2027-01-22",
      "2n": "2026-12-16"
    },
    "inst-u4-empalmes-equipos": {
      "titulo": "Sesión 4 — Empalmes, enlace y equipos",
      "unidad": "fibra-optica",
      "1r": "2027-01-26",
      "2n": "2026-12-16"
    },
    "inst-u4-perdidas-y-medidas": {
      "titulo": "Sesión 5 — Pérdidas y margen",
      "unidad": "fibra-optica",
      "1r": "2027-01-26",
      "2n": "2026-12-18"
    },
    "inst-u4-aparatos-medida": {
      "titulo": "Sesión 6 — Aparatos de medida y averías",
      "unidad": "fibra-optica",
      "1r": "2027-01-29",
      "2n": "2026-12-21"
    },
    "inst-u4-hoja-practica": {
      "titulo": "Sesión 7 — Práctica en papel: inventario y cálculo de enlaces",
      "unidad": "fibra-optica",
      "1r": "2027-01-29",
      "2n": "2026-12-21"
    },
    "inst-u4-repaso": {
      "titulo": "Sesión 8 — Repaso de la unidad",
      "unidad": "fibra-optica",
      "1r": "2027-02-02",
      "2n": "2026-12-22"
    },
    "inst-u5-acceso-internet": {
      "titulo": "Sesión 1 — Cómo llega Internet a casa",
      "unidad": "sistemas-inalambricos",
      "1r": "2027-02-02",
      "2n": "2026-12-22"
    },
    "inst-u5-ondas": {
      "titulo": "Sesión 2 — Las ondas: lo que viaja por el aire",
      "unidad": "sistemas-inalambricos",
      "1r": "2027-02-05",
      "2n": "2027-01-08"
    },
    "inst-u5-alcance": {
      "titulo": "Sesión 3 — Redes inalámbricas: de la WPAN a la WWAN",
      "unidad": "sistemas-inalambricos",
      "1r": "2027-02-11",
      "2n": "2027-01-11"
    },
    "inst-u5-bandas": {
      "titulo": "Sesión 4 — 2,4 GHz, 5 GHz y 6 GHz",
      "unidad": "sistemas-inalambricos",
      "1r": "2027-02-12",
      "2n": "2027-01-12"
    },
    "inst-u5-estandares": {
      "titulo": "Sesión 5 — Las versiones del wifi: 802.11 y Wi-Fi 4, 5, 6 y 7",
      "unidad": "sistemas-inalambricos",
      "1r": "2027-02-18",
      "2n": "2027-01-13"
    },
    "inst-u5-seguridad": {
      "titulo": "Sesión 6 — Seguridad wifi",
      "unidad": "sistemas-inalambricos",
      "1r": "2027-02-23",
      "2n": "2027-01-18"
    },
    "inst-u5-punto-acceso": {
      "titulo": "Sesión 7 — El punto de acceso, el SSID y el PoE",
      "unidad": "sistemas-inalambricos",
      "1r": "2027-02-25",
      "2n": "2027-01-19"
    },
    "inst-u5-repetidores": {
      "titulo": "Sesión 8 — Repetidores y wifi en malla",
      "unidad": "sistemas-inalambricos",
      "1r": "2027-03-04",
      "2n": "2027-01-20"
    },
    "inst-u5-repaso": {
      "titulo": "Sesión 9 — Repaso de la unidad",
      "unidad": "sistemas-inalambricos",
      "1r": "2027-03-09",
      "2n": "2027-01-22"
    },
    "inst-u6-electronica-red": {
      "titulo": "Sesión 1 — La electrónica de red y el armario",
      "unidad": "dispositivos-interconexion",
      "1r": "2027-03-09",
      "2n": "2027-01-25"
    },
    "inst-u6-hub": {
      "titulo": "Sesión 2 — El hub y las colisiones",
      "unidad": "dispositivos-interconexion",
      "1r": "2027-03-12",
      "2n": "2027-01-26"
    },
    "inst-u6-switch": {
      "titulo": "Sesión 3 — El switch aprende: la tabla MAC",
      "unidad": "dispositivos-interconexion",
      "1r": "2027-03-16",
      "2n": "2027-01-27"
    },
    "inst-u6-tabla-mac": {
      "titulo": "Sesión 4 — La tabla MAC, paso a paso",
      "unidad": "dispositivos-interconexion",
      "1r": "2027-03-19",
      "2n": "2027-01-29"
    },
    "inst-u6-switches": {
      "titulo": "Sesión 5 — Los switches por fuera",
      "unidad": "dispositivos-interconexion",
      "1r": "2027-03-23",
      "2n": "2027-02-01"
    },
    "inst-u6-dominios": {
      "titulo": "Sesión 6 — Dominios de colisión y de difusión",
      "unidad": "dispositivos-interconexion",
      "1r": "2027-04-06",
      "2n": "2027-02-02"
    },
    "inst-u6-dominios-practica": {
      "titulo": "Sesión 7 — Dominios: a practicar",
      "unidad": "dispositivos-interconexion",
      "1r": "2027-04-09",
      "2n": "2027-02-03"
    },
    "inst-u6-router": {
      "titulo": "Sesión 8 — El router y la puerta de enlace",
      "unidad": "dispositivos-interconexion",
      "1r": "2027-04-13",
      "2n": "2027-02-05"
    },
    "inst-u6-seguridad": {
      "titulo": "Sesión 9 — Cortafuegos, proxy, VPN y pasarela",
      "unidad": "dispositivos-interconexion",
      "1r": "2027-04-16",
      "2n": "2027-02-08"
    },
    "inst-u6-punta-a-punta": {
      "titulo": "Sesión 10 — Un mensaje de punta a punta",
      "unidad": "dispositivos-interconexion",
      "1r": "2027-04-20",
      "2n": "2027-02-09"
    },
    "inst-u6-repaso": {
      "titulo": "Sesión 11 — Repaso de la unidad",
      "unidad": "dispositivos-interconexion",
      "1r": "2027-04-20",
      "2n": "2027-02-10"
    },
    "inst-u7-de-c-a-b": {
      "titulo": "Sesión 1 — De la clase C a la clase B: la hoja doble",
      "unidad": "subredes",
      "1r": "2027-04-23",
      "2n": "2027-02-15"
    },
    "inst-u7-mascara-b": {
      "titulo": "Sesión 2 — La máscara de clase B, paso a paso",
      "unidad": "subredes",
      "1r": "2027-04-27",
      "2n": "2027-02-16"
    },
    "inst-u7-salto-tercero": {
      "titulo": "Sesión 3 — El salto en el 3º número",
      "unidad": "subredes",
      "1r": "2027-04-30",
      "2n": "2027-02-17"
    },
    "inst-u7-salto-cuarto": {
      "titulo": "Sesión 4 — El salto en el 4º número",
      "unidad": "subredes",
      "1r": "2027-05-04",
      "2n": "2027-02-19"
    },
    "inst-u7-primera-segunda": {
      "titulo": "Sesión 5 — La 1ª y la 2ª subred",
      "unidad": "subredes",
      "1r": "2027-05-07",
      "2n": "2027-02-22"
    },
    "inst-u7-puedo-dar-ip": {
      "titulo": "Sesión 6 — ¿Puedo dar esta IP?",
      "unidad": "subredes",
      "1r": "2027-05-11",
      "2n": "2027-02-23"
    },
    "inst-u7-caso-empresa": {
      "titulo": "Sesión 7 — El caso de una empresa, de punta a punta",
      "unidad": "subredes",
      "1r": "2027-05-14",
      "2n": "2027-02-24"
    },
    "inst-u7-repaso": {
      "titulo": "Sesión 8 — Repaso de la unidad",
      "unidad": "subredes",
      "1r": "2027-05-14",
      "2n": "2027-03-03"
    },
    "inst-u8-que-es": {
      "titulo": "Sesión 1 — El cableado estructurado: el edificio por dentro",
      "unidad": "cableado-estructurado",
      "1r": "2027-05-18",
      "2n": "2027-03-08"
    },
    "inst-u8-canalizaciones": {
      "titulo": "Sesión 2 — Canalizaciones: por dónde van los cables",
      "unidad": "cableado-estructurado",
      "1r": "2027-05-18",
      "2n": "2027-03-09"
    },
    "inst-u8-armario": {
      "titulo": "Sesión 3 — El armario de planta",
      "unidad": "cableado-estructurado",
      "1r": "2027-05-21",
      "2n": "2027-03-10"
    },
    "inst-u3-herramientas": {
      "titulo": "Sesión 4 — Herramientas del cable de cobre",
      "unidad": "cableado-estructurado",
      "1r": "2027-05-25",
      "2n": "2027-03-12"
    },
    "inst-u3-taller-latiguillo": {
      "titulo": "Sesión 5 — Taller: fabrica un latiguillo directo",
      "unidad": "cableado-estructurado",
      "1r": "2027-05-25",
      "2n": "2027-03-12"
    },
    "inst-u3-taller-cruzado-averias": {
      "titulo": "Sesión 6 — Taller: cable cruzado y diagnóstico de averías",
      "unidad": "cableado-estructurado",
      "1r": "2027-05-28",
      "2n": "2027-03-15"
    },
    "inst-u8-taller-toma-panel": {
      "titulo": "Sesión 7 — Taller: toma de pared y panel de parcheo",
      "unidad": "cableado-estructurado",
      "1r": "2027-06-01",
      "2n": "2027-03-16"
    },
    "inst-u8-plano": {
      "titulo": "Sesión 8 — Planos y documentación de la red",
      "unidad": "cableado-estructurado",
      "1r": "2027-06-04"
    },
    "inst-u8-taller-canaleta": {
      "titulo": "Sesión 9 — Taller: canaleta y caja de superficie",
      "unidad": "cableado-estructurado",
      "1r": "2027-06-08"
    },
    "inst-u8-taller-switches": {
      "titulo": "Sesión 10 — Taller: prueba las bocas de un switch y une dos switches",
      "unidad": "cableado-estructurado",
      "1r": "2027-06-08",
      "2n": "2027-03-17"
    },
    "inst-u9-oficina-diseno": {
      "titulo": "Sesión 11 — Proyecto: diseña la red de la gestoría",
      "unidad": "cableado-estructurado",
      "1r": "2027-06-11"
    },
    "inst-u9-oficina-montaje": {
      "titulo": "Sesión 12 — Proyecto: monta tu parte de la gestoría",
      "unidad": "cableado-estructurado",
      "1r": "2027-06-15"
    },
    "inst-u9-oficina-entrega": {
      "titulo": "Sesión 13 — Proyecto: prueba y entrega la red",
      "unidad": "cableado-estructurado",
      "1r": "2027-06-15"
    }
  }
}
;
