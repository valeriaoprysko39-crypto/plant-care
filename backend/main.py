import os, re
from datetime import date as dt_date
from typing import Optional
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from .db import Booking, Client, Service, Slot, Specialist, get_db, init

BASE = os.path.dirname(os.path.abspath(__file__))
ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "admin123")  # учебный пароль админа
app = FastAPI(title="Зелёный уход")
init()

def bad(msg, code=400):
    raise HTTPException(code, msg)

def clean_phone(p):
    p = (p or "").strip()
    if not re.fullmatch(r"\+?[0-9\s\-()]{10,18}", p):
        bad("Введите телефон в формате +7 900 123-45-67")
    digits = re.sub(r"\D", "", p)
    if not 10 <= len(digits) <= 12:
        bad("Телефон должен содержать от 10 до 12 цифр")
    return digits

def admin(token):
    if token != ADMIN_TOKEN:
        bad("Неверный пароль администратора", 401)

class BookingIn(BaseModel):
    name: str = ""
    phone: str = ""
    address: str = ""
    service_id: int
    slot_id: int

class CancelIn(BaseModel):
    phone: str = ""

class SlotIn(BaseModel):
    specialist_id: int
    date: str
    time: str

def bk(b):
    return dict(id=b.id, status=b.status, address=b.address, client=b.client.name, phone=b.client.phone,
                service=b.service.title, price=b.service.price, date=b.slot.date, time=b.slot.time,
                specialist=b.slot.specialist.name)

@app.get("/api/services")
def services(db: Session = Depends(get_db)):
    return [dict(id=s.id, title=s.title, description=s.description, price=s.price, duration=s.duration) for s in db.query(Service)]

@app.get("/api/specialists")
def specialists(db: Session = Depends(get_db)):
    return [dict(id=s.id, name=s.name, role=s.role) for s in db.query(Specialist)]

@app.get("/api/slots")
def slots(date: str, specialist_id: Optional[int] = None, db: Session = Depends(get_db)):
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        bad("Дата должна быть в формате ГГГГ-ММ-ДД")
    q = db.query(Slot).filter(Slot.date == date)
    if specialist_id:
        q = q.filter(Slot.specialist_id == specialist_id)
    return [dict(id=s.id, date=s.date, time=s.time, is_booked=s.is_booked, specialist_id=s.specialist_id,
                 specialist=s.specialist.name) for s in q.order_by(Slot.time, Slot.specialist_id)]

@app.post("/api/bookings", status_code=201)
def create_booking(b: BookingIn, db: Session = Depends(get_db)):
    name, address, phone = b.name.strip(), b.address.strip(), clean_phone(b.phone)
    if len(name) < 2:
        bad("Укажите имя (минимум 2 символа)")
    if len(address) < 5:
        bad("Укажите адрес, куда приехать специалисту")
    if not db.get(Service, b.service_id):
        bad("Такой услуги нет", 404)
    slot = db.get(Slot, b.slot_id)
    if not slot:
        bad("Такого времени нет", 404)
    if slot.date < dt_date.today().isoformat():
        bad("Нельзя записаться на прошедшую дату")
    if slot.is_booked:
        bad("Это время уже занято. Выберите другое.", 409)
    client = db.query(Client).filter_by(phone=phone).first()
    if client:
        client.name = name
    else:
        client = Client(name=name, phone=phone)
    slot.is_booked = True
    booking = Booking(client=client, service_id=b.service_id, slot=slot, address=address)
    db.add(booking)
    db.commit()
    return {"id": booking.id, "message": "Запись создана"}

@app.get("/api/bookings")
def my_bookings(phone: str, db: Session = Depends(get_db)):
    rows = db.query(Booking).join(Client).filter(Client.phone == clean_phone(phone)).all()
    return sorted([bk(b) for b in rows], key=lambda x: (x["date"], x["time"]))

def cancel(db, bid, phone=None):
    b = db.get(Booking, bid)
    if not b:
        bad("Запись не найдена", 404)
    if phone is not None and b.client.phone != phone:
        bad("Эта запись оформлена на другой номер", 403)
    if b.status == "cancelled":
        bad("Запись уже отменена", 409)
    b.status = "cancelled"
    b.slot.is_booked = False
    db.commit()
    return {"message": "Запись отменена, время освободилось"}

@app.post("/api/bookings/{bid}/cancel")
def cancel_booking(bid: int, body: CancelIn, db: Session = Depends(get_db)):
    return cancel(db, bid, clean_phone(body.phone))

@app.get("/api/admin/bookings")
def admin_bookings(x_admin_token: str = Header(""), db: Session = Depends(get_db)):
    admin(x_admin_token)
    return sorted([bk(b) for b in db.query(Booking)], key=lambda x: (x["date"], x["time"]))

@app.post("/api/admin/bookings/{bid}/cancel")
def admin_cancel(bid: int, x_admin_token: str = Header(""), db: Session = Depends(get_db)):
    admin(x_admin_token)
    return cancel(db, bid)

@app.post("/api/admin/slots", status_code=201)
def admin_add_slot(s: SlotIn, x_admin_token: str = Header(""), db: Session = Depends(get_db)):
    admin(x_admin_token)
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", s.date) or not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", s.time):
        bad("Проверьте дату (ГГГГ-ММ-ДД) и время (ЧЧ:ММ)")
    if not db.get(Specialist, s.specialist_id):
        bad("Специалист не найден", 404)
    db.add(Slot(specialist_id=s.specialist_id, date=s.date, time=s.time))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        bad("Такое время у специалиста уже есть", 409)
    return {"message": "Время добавлено"}

DIST = os.path.join(BASE, "..", "frontend", "dist")  # готовый React-сайт после npm run build
if os.path.isdir(DIST):
    app.mount("/", StaticFiles(directory=DIST, html=True), name="site")
