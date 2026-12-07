import os, sys
from datetime import date, timedelta
import pytest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend import main
from backend.db import Base, get_db, seed

TOMORROW = (date.today() + timedelta(days=1)).isoformat()
GOOD = {"name": "Мария", "phone": "+7 900 123-45-67", "address": "ул. Ленина, 5, кв. 12", "service_id": 1}

@pytest.fixture()
def client(tmp_path):
    eng = create_engine(f"sqlite:///{tmp_path / 'test.db'}", connect_args={"check_same_thread": False})
    Base.metadata.create_all(eng)
    Session = sessionmaker(bind=eng, autoflush=False)
    with Session() as s:
        seed(s)
    def override():
        with Session() as s:
            yield s
    main.app.dependency_overrides[get_db] = override
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()

def slot_id(client, i=0):
    return client.get(f"/api/slots?date={TOMORROW}").json()[i]["id"]

def book(client, **over):
    data = {**GOOD, "slot_id": slot_id(client), **over}
    return client.post("/api/bookings", json=data)

def test_01_services_list(client):
    r = client.get("/api/services")
    assert r.status_code == 200 and len(r.json()) == 6

def test_02_slots_for_date(client):
    r = client.get(f"/api/slots?date={TOMORROW}")
    assert r.status_code == 200 and len(r.json()) == 12

def test_03_invalid_date_format(client):
    assert client.get("/api/slots?date=07-12-2026").status_code == 400

def test_04_create_booking_ok(client):
    r = book(client)
    assert r.status_code == 201 and r.json()["id"] == 1

def test_05_double_booking_rejected(client):
    sid = slot_id(client)
    assert client.post("/api/bookings", json={**GOOD, "slot_id": sid}).status_code == 201
    assert client.post("/api/bookings", json={**GOOD, "slot_id": sid}).status_code == 409

def test_06_invalid_phone(client):
    assert book(client, phone="abc").status_code == 400

def test_07_short_name(client):
    assert book(client, name="М").status_code == 400

def test_08_empty_address(client):
    assert book(client, address="  ").status_code == 400

def test_09_unknown_service(client):
    assert book(client, service_id=999).status_code == 404

def test_10_cancel_frees_slot(client):
    sid = slot_id(client)
    bid = client.post("/api/bookings", json={**GOOD, "slot_id": sid}).json()["id"]
    assert client.post(f"/api/bookings/{bid}/cancel", json={"phone": GOOD["phone"]}).status_code == 200
    assert client.post("/api/bookings", json={**GOOD, "slot_id": sid}).status_code == 201

def test_11_cancel_wrong_phone(client):
    bid = book(client).json()["id"]
    assert client.post(f"/api/bookings/{bid}/cancel", json={"phone": "+7 911 000-00-00"}).status_code == 403

def test_12_admin_requires_password(client):
    assert client.get("/api/admin/bookings").status_code == 401
    assert client.get("/api/admin/bookings", headers={"X-Admin-Token": "admin123"}).status_code == 200

def test_13_admin_duplicate_slot(client):
    h = {"X-Admin-Token": "admin123"}
    s = {"specialist_id": 1, "date": "2030-01-10", "time": "10:00"}
    assert client.post("/api/admin/slots", json=s, headers=h).status_code == 201
    assert client.post("/api/admin/slots", json=s, headers=h).status_code == 409
