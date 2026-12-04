from fastapi import FastAPI, Path, Query, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session
from typing import List
import jwt

from database import engine, get_db, Base
from models import Movie as MovieModel
from schemas import MovieCreate, MovieUpdate, MovieResponse, User

# ─── Configuración ────────────────────────────────────────────────────────────
SECRET_KEY = "mi_clave_secreta_supersegura"
ALGORITHM  = "HS256"

# Crear tablas en la BD al iniciar
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Mi aplicación",
    description="Una API con FastAPI y SQLAlchemy",
    version="0.0.1"
)

# ─── CORS Middleware ──────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Autenticación JWT ────────────────────────────────────────────────────────

def create_token(data: dict) -> str:
    return jwt.encode(data, SECRET_KEY, algorithm=ALGORITHM)


def validate_token(token: str) -> dict:
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])


class JWTBearer(HTTPBearer):
    async def __call__(self, request: Request):
        credentials = await super().__call__(request)
        token = credentials.credentials.removeprefix("Bearer ").strip()
        try:
            validate_token(token)
        except Exception:
            raise HTTPException(status_code=403, detail="Token inválido o expirado")


# ─── Rutas ────────────────────────────────────────────────────────────────────

@app.get("/", tags=["Home"])
def message():
    return HTMLResponse("<h1>Bienvenido a la API de Películas</h1>")


# ── Auth ───────────────────────────────────────────────────────────────────────

@app.post("/login", tags=["Auth"])
def login(user: User):
    if user.email == "admin@gmail.com" and user.password == "admin":
        token = create_token({"email": user.email})
        return JSONResponse(content={"token": token}, status_code=200)
    raise HTTPException(status_code=401, detail="Credenciales incorrectas")


# ── Movies ─────────────────────────────────────────────────────────────────────

@app.get("/movies", tags=["Movies"], response_model=List[MovieResponse],
         dependencies=[Depends(JWTBearer())])
def get_movies(db: Session = Depends(get_db)):
    """Retorna todas las películas."""
    movies = db.query(MovieModel).all()
    return movies


@app.get("/movies/{id}", tags=["Movies"], response_model=MovieResponse)
def get_movie(id: int = Path(gt=0), db: Session = Depends(get_db)):
    """Retorna una película por su id."""
    movie = db.query(MovieModel).filter(MovieModel.id == id).first()
    if not movie:
        raise HTTPException(status_code=404, detail="Película no encontrada")
    return movie


@app.get("/movies/", tags=["Movies"], response_model=List[MovieResponse])
def get_movies_by_category(category: str = Query(min_length=3, max_length=50),
                            db: Session = Depends(get_db)):
    """Filtra películas por categoría."""
    movies = db.query(MovieModel).filter(
        MovieModel.category.ilike(f"%{category}%")
    ).all()
    return movies


@app.post("/movies", tags=["Movies"], response_model=MovieResponse,
          status_code=201, dependencies=[Depends(JWTBearer())])
def create_movie(movie: MovieCreate, db: Session = Depends(get_db)):
    """Crea una nueva película. Requiere autenticación."""
    db_movie = MovieModel(**movie.model_dump())
    db.add(db_movie)
    db.commit()
    db.refresh(db_movie)
    return db_movie


@app.put("/movies/{id}", tags=["Movies"], response_model=MovieResponse,
         dependencies=[Depends(JWTBearer())])
def update_movie(id: int, movie: MovieUpdate, db: Session = Depends(get_db)):
    """Actualiza una película por id. Requiere autenticación."""
    db_movie = db.query(MovieModel).filter(MovieModel.id == id).first()
    if not db_movie:
        raise HTTPException(status_code=404, detail="Película no encontrada")
    for key, value in movie.model_dump().items():
        setattr(db_movie, key, value)
    db.commit()
    db.refresh(db_movie)
    return db_movie


@app.delete("/movies/{id}", tags=["Movies"],
            dependencies=[Depends(JWTBearer())])
def delete_movie(id: int, db: Session = Depends(get_db)):
    """Elimina una película por id. Requiere autenticación."""
    db_movie = db.query(MovieModel).filter(MovieModel.id == id).first()
    if not db_movie:
        raise HTTPException(status_code=404, detail="Película no encontrada")
    db.delete(db_movie)
    db.commit()
    return JSONResponse(content={"message": "Película eliminada exitosamente"}, status_code=200)
