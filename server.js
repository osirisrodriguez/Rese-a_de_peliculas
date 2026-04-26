const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const multer = require('multer');
const fs = require('fs');

const app = express();

// ==============================
// CONFIGURACIÓN GENERAL
// ==============================

// Servir archivos estáticos
app.use(express.static(path.join(__dirname, 'publico')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const PORT = 8080;

// ==============================
// CONEXIÓN A MONGODB
// ==============================

mongoose.connect('mongodb://127.0.0.1:27017/TIRN_BD')
    .then(() => console.log('Conectado a MongoDB'))
    .catch(err => console.error(err));

// ==============================
// MODELOS
// ==============================

const MovieSchema = new mongoose.Schema({
    name: String,
    year: Number,
    director: String,
    review: String,
    actors: [String],
    imageUrl: String // Nueva propiedad para almacenar la URL de la imagen
});

const UserSchema = new mongoose.Schema({
    name: String,
    contra: String,
    email: String,
    rank: String
});

const Movie = mongoose.model('Movies', MovieSchema, 'Movies');
const User = mongoose.model('Users', UserSchema, 'Users');

// ==============================
// RUTAS GENERALES
// ==============================

// Obtener lista simple de películas
app.get('/movies', async (req, res) => {
    try {
        const movies = await Movie.find({}, '_id name');
        res.json(movies);
    } catch (error) {
        res.status(500).json({
            error: 'Error al obtener películas'
        });
    }
});

// Obtener lista simple de usuarios
app.get('/users', async (req, res) => {
    try {
        const users = await User.find({}, '_id name');
        res.json(users);
    } catch (error) {
        res.status(500).json({
            error: 'Error al obtener usuarios'
        });
    }
});

// ==============================
// LOGIN
// ==============================

app.post('/api/login', async (req, res) => {
    const { name, pass } = req.body;

    try {
        const usuario = await User.findOne(
            {
                name: name,
                contra: pass
            },
            '_id rank'
        );

        if (usuario) {
            return res.json({
                success: true,
                user: {
                    id: usuario._id,
                    rank: usuario.rank
                }
            });
        }

        res.json({
            success: false,
            message: 'Credenciales incorrectas'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error en el servidor'
        });
    }
});

// ==============================
// REGISTRO DE USUARIOS
// ==============================

// Registro normal
app.post('/api/registro', async (req, res) => {
    const { name, email, pass, rank } = req.body;

    try {
        const existe = await User.findOne({
            $or: [
                { name: name },
                { email: email }
            ]
        });

        if (existe) {
            return res.json({
                success: false,
                message: 'El usuario ya existe'
            });
        }

        const nuevoUsuario = new User({
            name: name,
            email: email,
            contra: pass,
            rank: rank || 'user'
        });

        await nuevoUsuario.save();

        res.json({
            success: true,
            message: 'Usuario registrado correctamente'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error en el servidor'
        });
    }
});

// Registro desde admin
app.post('/api/admin_nu', async (req, res) => {
    const { name, email, pass, rank } = req.body;

    try {
        const existe = await User.findOne({
            $or: [
                { name: name },
                { email: email }
            ]
        });

        if (existe) {
            return res.json({
                success: false,
                message: 'El usuario ya existe'
            });
        }

        const nuevoUsuario = new User({
            name: name,
            email: email,
            contra: pass,
            rank: rank
        });

        await nuevoUsuario.save();

        res.json({
            success: true,
            message: 'Usuario registrado correctamente'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error en el servidor'
        });
    }
});

// ==============================
// USUARIOS - CONSULTAR / EDITAR / ELIMINAR
// ==============================

// Obtener usuario por ID
app.get('/api/user/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const user = await User.findById(id);

        if (!user) {
            return res.json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        res.json({
            success: true,
            user: user
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error en el servidor'
        });
    }
});

// Editar usuario
app.post('/api/edit_user', async (req, res) => {
    const { id, name, email, pass, rank } = req.body;

    try {
        const usuario = await User.findById(id);

        if (!usuario) {
            return res.json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        const existe = await User.findOne({
            _id: { $ne: id },
            $or: [
                { name: name },
                { email: email }
            ]
        });

        if (existe) {
            return res.json({
                success: false,
                message: 'El nombre o email ya está en uso'
            });
        }

        const nuevaContra =
            pass && pass.trim() !== ''
                ? pass
                : usuario.contra;

        await User.findByIdAndUpdate(id, {
            name: name,
            email: email,
            contra: nuevaContra,
            rank: rank
        });

        res.json({
            success: true,
            message: 'Usuario actualizado correctamente'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error en el servidor'
        });
    }
});

// Eliminar usuario
app.post('/api/delete_user', async (req, res) => {
    const { id } = req.body;

    try {
        const usuario = await User.findById(id);

        if (!usuario) {
            return res.json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        if (usuario.rank === 'master') {
            return res.json({
                success: false,
                message: 'No se puede eliminar un usuario master'
            });
        }

        await User.findByIdAndDelete(id);

        res.json({
            success: true,
            message: 'Usuario eliminado correctamente'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error en el servidor'
        });
    }
});

// ==============================
// PELÍCULAS - CONSULTAR
// ==============================

// Obtener película por ID
app.get('/api/movie/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const movie = await Movie.findById(id);

        if (!movie) {
            return res.json({
                success: false,
                message: 'Película no encontrada'
            });
        }

        res.json({
            success: true,
            movie: movie
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error en el servidor'
        });
    }
});

// Buscar película por nombre
app.get('/api/movie/name/:name', async (req, res) => {
    try {
        const movie = await Movie.findOne({
            name: new RegExp(req.params.name, 'i')
        });

        if (!movie) {
            return res.json({
                success: false,
                message: 'Película no encontrada'
            });
        }

        res.json({
            success: true,
            movie: movie
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error en el servidor'
        });
    }
});

// ==============================
// PELÍCULAS - CRUD
// ==============================

// ==============================
// NUEVO CÓDIGO PARA SUBIR IMÁGENES
// ==============================

// Asegurar que la carpeta 'imagenes' existe
const uploadDir = 'imagenes';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configurar almacenamiento - SIN RESTRICCIONES DE EXTENSIÓN
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {

        const nombreLimpio = req.body.name
            .toLowerCase()
            .trim()
            .replace(/\s+/g, '-')        // espacios → -
            .replace(/[^\w-]/g, '');     // quitar acentos y símbolos

        const extension = path.extname(file.originalname);

        cb(null, `${nombreLimpio}${extension}`);
    }
});

// Configurar multer - SIN FILTRO DE TIPO DE ARCHIVO (permite todo)
const upload = multer({ 
    storage: storage,
    limits: { 
        fileSize: 10 * 1024 * 1024 // Límite de 10MB (puedes ajustarlo)
    }
    // SIN fileFilter - acepta CUALQUIER extensión
});

// Servir archivos estáticos desde la carpeta 'imagenes'
app.use('/imagenes', express.static('imagenes'));

// Endpoint para crear película con imagen
app.post('/api/movies', upload.single('image'), async (req, res) => {
    try {
        const { name, year, director, review, actors } = req.body;

        const nombreLimpio = name
            .toLowerCase()
            .trim()
            .replace(/\s+/g, '-')
            .replace(/[^\w-]/g, '');

        let imageUrl = null;

        if (req.file) {
            const extension = path.extname(req.file.originalname);
            imageUrl = `/imagenes/${nombreLimpio}${extension}`;
        }

        const nuevaMovie = new Movie({
            name,
            year: Number(year),
            director,
            review,
            actors: actors.split(',').map(a => a.trim()),
            imageUrl
        });

        await nuevaMovie.save();

        res.json({ success: true, message: "Película guardada correctamente" });

    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
});

// Endpoint para actualizar película
app.put('/api/movies/:id', upload.single('image'), async (req, res) => {
    try {
        const nombreLimpio = req.body.name
            .toLowerCase()
            .trim()
            .replace(/\s+/g, '-')
            .replace(/[^\w-]/g, '');

        const updateData = {
            name: req.body.name,
            year: Number(req.body.year),
            director: req.body.director,
            review: req.body.review,
            actors: req.body.actors.split(',').map(a => a.trim())
        };

        if (req.file) {
            const extension = path.extname(req.file.originalname);
            updateData.imageUrl = `/imagenes/${nombreLimpio}${extension}`;
        }

        const movie = await Movie.findByIdAndUpdate(req.params.id, updateData, { new: true });

        if (!movie) {
            return res.json({ success: false, message: "Película no encontrada" });
        }

        res.json({ success: true, message: "Película actualizada correctamente" });

    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
});

// Endpoint para eliminar película (y su imagen asociada)
app.delete('/api/movies/:id', async (req, res) => {
    try {
        const movie = await Movie.findById(req.params.id);
        
        if (!movie) {
            return res.json({ success: false, message: "Película no encontrada" });
        }
        
        // Eliminar la imagen asociada si existe
        if (movie.imageUrl) {
            const imagePath = path.join(__dirname, movie.imageUrl);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }
        
        await Movie.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: "Película eliminada correctamente" });
        
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
});

// ==============================
// INICIAR SERVIDOR
// ==============================

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});