import importlib.util
import json
from datetime import date, datetime
from pathlib import Path

import pyarrow as pa
import pyarrow.parquet as pq
import pytest

from app.repositories.analytics_charts import load_analytics_chart

script = Path(__file__).resolve().parents[2] / "actualizar_trm.py"
spec = importlib.util.spec_from_file_location("actualizar_trm", script)
assert spec is not None and spec.loader is not None
actualizar_trm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(actualizar_trm)


@pytest.fixture
def chart(tmp_path):
    table = pa.table(
        {
            "PERIODO": pa.array([datetime(2025, 11, 1), datetime(2025, 12, 1)],
                                type=pa.timestamp("ns")),
            "ANIO": pa.array([2025, 2025], type=pa.int32()),
            "MES": pa.array([11, 12], type=pa.int32()),
            "TRM_PROMEDIO_COP_USD": pa.array([3900.0, 4000.0], type=pa.float64()),
        }
    )
    pq.write_table(table, tmp_path / "trm_mensual_2021_2026.parquet")
    entry = {
        "id": "trm_mensual_2021_2026",
        "archivo": "trm_mensual_2021_2026.parquet",
        "estado": "disponible",
        "actualizado_en": None,
        "columnas": table.column_names,
        "registros": len(table),
    }
    (tmp_path / "manifest_dashboard.json").write_text(
        json.dumps({"visualizaciones": [entry]}), encoding="utf-8"
    )
    return tmp_path


def test_actualiza_meses_con_dias_de_vigencia_y_conserva_historial(chart):
    calls = []

    def consultar(fecha):
        calls.append(fecha)
        if fecha == date(2025, 12, 1):
            return 4000.0, date(2025, 12, 30)
        if fecha in (date(2025, 12, 31), date(2026, 1, 1)):
            return 4300.0, date(2026, 1, 2)
        assert fecha == date(2026, 1, 3)
        return 4600.0, fecha

    last = actualizar_trm.actualizar(chart, date(2026, 1, 3), consultar)
    result = load_analytics_chart(chart, "trm_mensual_2021_2026")
    assert calls == [date(2025, 12, 1), date(2025, 12, 31), date(2026, 1, 1),
                     date(2026, 1, 3), date(2026, 1, 3)]
    assert [row["TRM_PROMEDIO_COP_USD"] for row in result.data] == [3900.0, 4009.68, 4400.0]
    assert last["PERIODO"] == datetime(2026, 1, 1)
    assert result.data[-1]["FECHA_TRM_DIARIA"] == "2026-01-03"
    assert result.data[-1]["TRM_DIARIA_COP_USD"] == 4600.0
    assert result.data[0]["TRM_DIARIA_COP_USD"] is None
    assert result.generated_at is not None


def test_actualizacion_posterior_sustituye_la_trm_diaria(chart):
    actualizar_trm.actualizar(
        chart, date(2025, 12, 3), lambda fecha: (4000.0, date(2025, 12, 3))
    )
    actualizar_trm.actualizar(
        chart, date(2025, 12, 4), lambda fecha: (4200.0, date(2025, 12, 4))
    )
    result = load_analytics_chart(chart, "trm_mensual_2021_2026")
    assert result.data[-1]["FECHA_TRM_DIARIA"] == "2025-12-04"
    assert result.data[-1]["TRM_DIARIA_COP_USD"] == 4200.0


def test_fallo_de_consulta_conserva_archivos(chart):
    parquet = chart / "trm_mensual_2021_2026.parquet"
    manifest = chart / "manifest_dashboard.json"
    original = parquet.read_bytes(), manifest.read_bytes()

    def fallo(fecha):
        raise ValueError(f"TRM no disponible: {fecha}")

    with pytest.raises(ValueError, match="TRM no disponible"):
        actualizar_trm.actualizar(chart, date(2026, 1, 3), fallo)
    assert (parquet.read_bytes(), manifest.read_bytes()) == original


def test_fallo_de_trm_diaria_conserva_archivos(chart):
    parquet = chart / "trm_mensual_2021_2026.parquet"
    manifest = chart / "manifest_dashboard.json"
    original = parquet.read_bytes(), manifest.read_bytes()
    calls = 0

    def consultar(fecha):
        nonlocal calls
        calls += 1
        if calls == 2:
            raise ValueError("TRM diaria no disponible")
        return 4000.0, date(2025, 12, 3)

    with pytest.raises(ValueError, match="TRM diaria no disponible"):
        actualizar_trm.actualizar(chart, date(2025, 12, 3), consultar)
    assert (parquet.read_bytes(), manifest.read_bytes()) == original


def test_respuesta_con_vigencia_invalida_no_se_publica(chart):
    def consultar(fecha):
        return 4000.0, fecha.replace(day=1) - actualizar_trm.timedelta(days=1)

    with pytest.raises(ValueError, match="TRM inválida"):
        actualizar_trm.actualizar(chart, date(2025, 12, 3), consultar)


def test_fallo_al_guardar_manifiesto_restaura_parquet(chart, monkeypatch):
    parquet = chart / "trm_mensual_2021_2026.parquet"
    manifest = chart / "manifest_dashboard.json"
    original = parquet.read_bytes(), manifest.read_bytes()
    replace = actualizar_trm.os.replace

    def fail_manifest(source, destination):
        if destination == manifest:
            raise OSError("No se pudo guardar el manifiesto")
        replace(source, destination)

    monkeypatch.setattr(actualizar_trm.os, "replace", fail_manifest)
    with pytest.raises(OSError, match="No se pudo guardar"):
        actualizar_trm.actualizar(
            chart, date(2025, 12, 3), lambda fecha: (4000.0, date(2025, 12, 3))
        )
    assert (parquet.read_bytes(), manifest.read_bytes()) == original
