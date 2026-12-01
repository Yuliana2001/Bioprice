#!/usr/bin/env python
"""Actualiza los promedios mensuales de TRM del dashboard."""

import importlib.util
import json
import math
import os
import subprocess
import sys
import tempfile
import urllib.request
import xml.etree.ElementTree as ET
from datetime import UTC, date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SERVICE_URL = (
    "https://www.superfinanciera.gov.co/SuperfinancieraWebServiceTRM/"
    "TCRMServicesWebService/TCRMServicesWebService"
)
CHART_ID = "trm_mensual_2021_2026"
COLUMNS = ["PERIODO", "ANIO", "MES", "TRM_PROMEDIO_COP_USD"]
DAILY_COLUMNS = ["FECHA_TRM_DIARIA", "TRM_DIARIA_COP_USD"]


def consultar_trm(fecha):
    body = (
        '<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" '
        'xmlns:trm="http://action.trm.services.generic.action.superfinanciera.nexura.sc.com.co/">'
        "<soap:Body><trm:queryTCRM><tcrmQueryAssociatedDate>"
        f"{fecha.isoformat()}"
        "</tcrmQueryAssociatedDate></trm:queryTCRM></soap:Body></soap:Envelope>"
    ).encode()
    request = urllib.request.Request(
        SERVICE_URL,
        data=body,
        headers={
            "Content-Type": "text/xml; charset=utf-8",
            "SOAPAction": "",
            "User-Agent": "BioPrice/1.0",
        },
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        root = ET.fromstring(response.read())
    resultado = root.find(".//return")
    if resultado is None or resultado.findtext("success") != "true":
        mensaje = resultado.findtext("message") if resultado is not None else None
        raise ValueError(f"La Superfinanciera no devolvió una TRM para {fecha}: {mensaje}")
    try:
        valor = float(resultado.findtext("value", ""))
        inicio = date.fromisoformat(resultado.findtext("validityFrom", "")[:10])
        fin = date.fromisoformat(resultado.findtext("validityTo", "")[:10])
    except ValueError as exc:
        raise ValueError(f"Respuesta de TRM inválida para {fecha}.") from exc
    if not math.isfinite(valor) or valor <= 0 or not inicio <= fecha <= fin:
        raise ValueError(f"Respuesta de TRM inválida para {fecha}.")
    return valor, fin


def calcular_meses(inicio, fin, consultar=consultar_trm):
    resultados = []
    actual = inicio
    while actual <= fin:
        mes = actual.month
        anio = actual.year
        total = 0.0
        dias = 0
        while actual <= fin and actual.year == anio and actual.month == mes:
            valor, vigente_hasta = consultar(actual)
            if not math.isfinite(valor) or valor <= 0 or vigente_hasta < actual:
                raise ValueError(f"TRM inválida para {actual}.")
            siguiente_mes = date(anio + (mes == 12), mes % 12 + 1, 1)
            ultimo = min(vigente_hasta, fin, siguiente_mes - timedelta(days=1))
            cantidad = (ultimo - actual).days + 1
            total += valor * cantidad
            dias += cantidad
            actual = ultimo + timedelta(days=1)
        resultados.append(
            {
                "PERIODO": datetime(anio, mes, 1),
                "ANIO": anio,
                "MES": mes,
                "TRM_PROMEDIO_COP_USD": round(total / dias, 2),
            }
        )
    return resultados


def actualizar(directory, hoy, consultar=consultar_trm):
    import pyarrow as pa
    import pyarrow.parquet as pq
    from app.repositories.analytics_charts import load_analytics_chart

    directory = Path(directory)
    manifest_path = directory / "manifest_dashboard.json"
    parquet_path = directory / f"{CHART_ID}.parquet"
    manifest_original = manifest_path.read_bytes()
    parquet_original = parquet_path.read_bytes()
    load_analytics_chart(directory, CHART_ID)
    manifest = json.loads(manifest_original)
    entry = next(item for item in manifest["visualizaciones"] if item.get("id") == CHART_ID)
    table = pq.read_table(parquet_path)
    if table.column_names not in (COLUMNS, COLUMNS + DAILY_COLUMNS) or table.num_rows == 0:
        raise ValueError("La serie de TRM existente no tiene las columnas o los datos esperados.")
    rows = table.to_pylist()
    periods = [row["PERIODO"] for row in rows]
    if any(not isinstance(period, datetime) for period in periods):
        raise ValueError("La serie de TRM contiene periodos inválidos.")
    if len(set(periods)) != len(periods):
        raise ValueError("La serie de TRM contiene meses duplicados.")
    last = max(periods)
    inicio = date(last.year, last.month, 1)
    if inicio > hoy:
        raise ValueError("La serie de TRM contiene fechas posteriores al mes actual.")
    nuevos = calcular_meses(inicio, hoy, consultar)
    trm_diaria, vigente_hasta = consultar(hoy)
    if not math.isfinite(trm_diaria) or trm_diaria <= 0 or vigente_hasta < hoy:
        raise ValueError(f"TRM diaria inválida para {hoy}.")
    nuevos[-1]["FECHA_TRM_DIARIA"] = hoy.isoformat()
    nuevos[-1]["TRM_DIARIA_COP_USD"] = trm_diaria
    anteriores = [row for row in rows if row["PERIODO"].date() < inicio]
    generado = datetime.now(UTC).isoformat()
    metadata = dict(table.schema.metadata or {})
    metadata[b"bioprice_generated_at"] = generado.encode("utf-8")
    schema = table.schema
    if table.column_names == COLUMNS:
        schema = schema.append(pa.field("FECHA_TRM_DIARIA", pa.string()))
        schema = schema.append(pa.field("TRM_DIARIA_COP_USD", pa.float64()))
    updated = pa.Table.from_pylist(
        anteriores + nuevos, schema=schema.with_metadata(metadata)
    )
    entry.update(
        columnas=updated.column_names,
        registros=updated.num_rows,
        actualizado_en=generado,
        estado="disponible",
        motivo=None,
    )
    if manifest_path.read_bytes() != manifest_original or parquet_path.read_bytes() != parquet_original:
        raise RuntimeError("Los datos cambiaron durante la consulta; vuelve a ejecutar el archivo.")

    temporales = []
    try:
        for content in (None, json.dumps(manifest, ensure_ascii=False, indent=2).encode("utf-8"),
                        parquet_original):
            with tempfile.NamedTemporaryFile(dir=directory, suffix=".tmp", delete=False) as temp:
                temporales.append(Path(temp.name))
                if content is None:
                    pq.write_table(updated, temp, compression="snappy")
                else:
                    temp.write(content)
        os.replace(temporales[0], parquet_path)
        try:
            os.replace(temporales[1], manifest_path)
        except OSError:
            os.replace(temporales[2], parquet_path)
            raise
    finally:
        for temporal in temporales:
            temporal.unlink(missing_ok=True)
    return nuevos[-1]


def main():
    if not all(importlib.util.find_spec(name) for name in ("pyarrow", "pydantic_settings")):
        python_backend = ROOT / "backend" / ".venv" / "Scripts" / "python.exe"
        if not python_backend.is_file():
            raise RuntimeError("Falta configurar el entorno de Python del backend.")
        if Path(sys.executable).resolve() == python_backend.resolve():
            raise RuntimeError("Faltan dependencias en el entorno de Python del backend.")
        return subprocess.run([str(python_backend), str(Path(__file__).resolve())], check=False).returncode

    sys.path.insert(0, str(ROOT / "backend"))
    from app.core.config import get_settings

    hoy = datetime.now(timezone(timedelta(hours=-5))).date()
    print("Consultando la TRM oficial. Esto puede tardar unos minutos...", flush=True)
    ultimo = actualizar(get_settings().analytics_data_dir, hoy)
    print(
        f"Dashboard actualizado hasta {hoy.isoformat()}. "
        f"TRM del día: {ultimo['TRM_DIARIA_COP_USD']:.2f} COP/USD. "
        f"Promedio de {ultimo['ANIO']}-{ultimo['MES']:02d}: "
        f"{ultimo['TRM_PROMEDIO_COP_USD']:.2f} COP/USD."
    )
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, RuntimeError, ET.ParseError) as exc:
        print(f"No se pudo actualizar la TRM: {exc}", file=sys.stderr)
        sys.exit(1)
