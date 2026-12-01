# Frontend de BioPrice BI

Aplicación Angular standalone con landing pública, autenticación y dashboard.

## Desarrollo

```powershell
npm ci
npm start
```

El servidor usa `proxy.conf.json` para reenviar `/api` a FastAPI en `http://127.0.0.1:8000`,
incluso al ejecutarlo con `ng serve`. Reinicia el servidor de desarrollo después de cambiar
la configuración del proxy o `angular.json`.

## Referencias de precios

La gráfica de fabricantes usa datos independientes en
[`equipment-price-reference.data.ts`](src/app/features/dashboard/equipment-price-reference.data.ts),
no los resultados DIAN o DANE. Los valores y volúmenes son demostrativos; para las cuatro
primeras familias, 2026 es parcial. Para aceleradores se incluyen escenarios sintéticos de
Varian y Elekta, con enlaces de contexto que no son fuente de los precios ni los vinculan a
modelos específicos. Para «Todos» los años, los aceleradores usan la mediana de las medianas
anuales y las demás familias su promedio ponderado: ambos son indicadores aproximados, no
medianas históricas. La conversión demostrativa usa 4.000 COP/USD y no es una TRM oficial.
Las referencias contractuales anteriores se conservan en los datos, pero no se muestran ni se
mezclan con los escenarios. No se modifican los demás indicadores.

## Validación

```powershell
npm run build
npm test -- --watch=false
```
