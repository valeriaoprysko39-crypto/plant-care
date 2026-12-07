"""База данных: SQLAlchemy ORM + SQLite (можно сменить на PostgreSQL через DATABASE_URL)."""
import os
from datetime import date, timedelta
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, UniqueConstraint, create_engine, func
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

URL = os.getenv("DATABASE_URL", "sqlite:///" + os.path.join(os.path.dirname(os.path.abspath(__file__)), "plants.db"))
engine = create_engine(URL, connect_args={"check_same_thread": False} if URL.startswith("sqlite") else {})
SessionLocal = sessionmaker(bind=engine, autoflush=False)
Base = declarative_base()

class Client(Base):
    __tablename__ = "clients"
    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    phone = Column(String(20), unique=True, nullable=False)

class Service(Base):
    __tablename__ = "services"
    id = Column(Integer, primary_key=True)
    title = Column(String(100), nullable=False)
    description = Column(String(300))
    price = Column(Integer, nullable=False)
    duration = Column(Integer, nullable=False)  # минуты

class Specialist(Base):
    __tablename__ = "specialists"
    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    role = Column(String(100))

class Slot(Base):
    __tablename__ = "slots"
    __table_args__ = (UniqueConstraint("specialist_id", "date", "time"),)
    id = Column(Integer, primary_key=True)
    specialist_id = Column(Integer, ForeignKey("specialists.id"), nullable=False)
    date = Column(String(10), nullable=False)  # ГГГГ-ММ-ДД
    time = Column(String(5), nullable=False)   # ЧЧ:ММ
    is_booked = Column(Boolean, default=False, nullable=False)
    specialist = relationship("Specialist")

class Booking(Base):
    __tablename__ = "bookings"
    id = Column(Integer, primary_key=True)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)
    service_id = Column(Integer, ForeignKey("services.id"), nullable=False)
    slot_id = Column(Integer, ForeignKey("slots.id"), nullable=False)
    address = Column(String(200), nullable=False)
    status = Column(String(20), default="active", nullable=False)  # active / cancelled
    created_at = Column(DateTime, server_default=func.now())
    client = relationship("Client")
    service = relationship("Service")
    slot = relationship("Slot")

def seed(s):
    if s.query(Service).count():
        return
    s.add_all([Service(title=t, description=d, price=p, duration=m) for t, d, p, m in [
        ("Полив и осмотр", "Проверим влажность, листья и корни, настроим режим полива.", 900, 45),
        ("Пересадка", "Новый горшок, свежий грунт и дренаж. Подберём размер под корни.", 1800, 90),
        ("Лечение растения", "Диагностика вредителей и болезней, план восстановления.", 2400, 90),
        ("Уход в отпуск", "Приедем, пока вы в отъезде: полив, свет, проветривание.", 1500, 60),
        ("Консультация флориста", "Подберём растения под свет, место и ваш график.", 1200, 60),
        ("Озеленение пространства", "Сезонная подборка растений для дома и офиса.", 4500, 120)]])
    s.add_all([Specialist(name=n, role=r) for n, r in [
        ("Анна Лесная", "Флорист-фитодизайнер"), ("Игорь Корнев", "Агроном"), ("Мира Ветрова", "Специалист по уходу")]])
    s.flush()
    for d in range(1, 8):
        day = (date.today() + timedelta(days=d)).isoformat()
        for sp in (1, 2, 3):
            for t in ("10:00", "12:00", "14:00", "16:00"):
                s.add(Slot(specialist_id=sp, date=day, time=t))
    s.commit()

def init():
    Base.metadata.create_all(engine)
    with SessionLocal() as s:
        seed(s)

def get_db():
    with SessionLocal() as s:
        yield s
