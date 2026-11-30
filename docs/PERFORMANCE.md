# Pruebas de rendimiento con Apache JMeter

Plan: `performance/nutrimarket_load_test.jmx` (login → catálogo → perfil con JWT extraído).

## Parámetros (se pasan con `-J`)

| Parámetro | Por defecto | Descripción |
|---|---|---|
| `threads` | 50 | usuarios virtuales |
| `rampup` | 20 | segundos para llegar a todos los usuarios |
| `loops` | 5 | repeticiones por usuario |
| `host` / `port` | 127.0.0.1 / 3000 | destino |

## Antes de ejecutar (obligatorio)

1. **Levantar la API con datos demo.** Opciones:
   - Local con BD en memoria: `npm run ci:api` (carga `.env.test`, que sube `AUTH_RATE_LIMIT`).
   - Con Atlas: `npm run seed:demo` y `npm run dev`, con `AUTH_RATE_LIMIT=100000` en su `.env` **solo durante la prueba**.
2. **Subir el límite de `/api/auth`.** Por defecto son 100 peticiones por IP cada 15 minutos. Con 50 usuarios x 5 ciclos se harían 250 logins y el exceso respondería `429`, lo que mediría el limitador y no el rendimiento.
3. **Atlas M0 (gratis):** tiene límite de 500 conexiones y rendimiento compartido. Si prueba contra Atlas, anótelo como limitación en el informe.

## Prueba de carga (carga esperada)

```bash
jmeter -n -t performance/nutrimarket_load_test.jmx -Jthreads=50 -Jrampup=20 -Jloops=5 \
  -l performance/resultados-carga.jtl -e -o performance/report-html-carga
```

## Prueba de estrés (llevar al límite)

Repita aumentando la carga hasta ver degradación o errores:

```bash
jmeter -n -t performance/nutrimarket_load_test.jmx -Jthreads=100 -Jrampup=30 -Jloops=5 -l performance/estres-100.jtl -e -o performance/report-html-estres-100
jmeter -n -t performance/nutrimarket_load_test.jmx -Jthreads=200 -Jrampup=30 -Jloops=5 -l performance/estres-200.jtl -e -o performance/report-html-estres-200
jmeter -n -t performance/nutrimarket_load_test.jmx -Jthreads=400 -Jrampup=30 -Jloops=5 -l performance/estres-400.jtl -e -o performance/report-html-estres-400
```

(La carpeta de salida `-o` debe estar vacía o no existir.)

## Qué reportar (valores reales, nunca supuestos)

Por cada ejecución: fecha, entorno (equipo, Atlas o local), versión de JMeter, threads/ramp-up/loops, **sample count, error %, throughput, mediana y percentiles p90/p95/p99**.

## Cómo interpretar

- **Login es el endpoint más lento a propósito:** usa bcrypt con 12 rondas (~250–400 ms de CPU por intento). Es esperable que sea el cuello de botella; es una decisión de seguridad.
- Error % alto con códigos `429`: se alcanzó el límite de `/api/auth`, no un problema de rendimiento.
- Error % alto con timeouts o `5xx`: cuello de botella real (CPU, pool de conexiones o red hacia Atlas).
- Compare mediana vs p95/p99: si se separan mucho, hay saturación bajo concurrencia.
