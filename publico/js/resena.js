// Mostrar caja de búsqueda/edición
function mostrarBusquedaEditar() {
    const editarBox = document.getElementById('editarBox');
    if (editarBox) {
        editarBox.style.display = 'block';
    }
}

// ================= CREAR (con imagen)
async function guardarResena() {
    const name = document.getElementById('movieName').value.trim();
    const year = document.getElementById('movieYear').value.trim();
    const director = document.getElementById('movieDirector').value.trim();
    const review = document.getElementById('movieReview').value.trim();
    const actors = document.getElementById('movieActors').value.trim();
    const imageFile = document.getElementById('movieImage').files[0];

    // VALIDACIÓN
    if (!name || !year || !director || !review || !actors) {
        alert("Todos los campos son obligatorios");
        return;
    }

    // Crear FormData para enviar archivo
    const formData = new FormData();
    formData.append('name', name);
    formData.append('year', Number(year));
    formData.append('director', director);
    formData.append('review', review);
    formData.append('actors', actors);
    if (imageFile) {
        formData.append('image', imageFile);
    }

    try {
        const res = await fetch('/api/movies', {
            method: 'POST',
            body: formData  // No incluir headers 'Content-Type'
        });

        const data = await res.json();

        if (data.success) {
            alert("Película guardada correctamente");
            limpiarFormulario();
        } else {
            alert(data.message);
        }

    } catch (error) {
        console.error(error);
        alert("Error al conectar con el servidor");
    }
}

// ================= BUSCAR Y EDITAR
async function buscarYEditar() {
    const nombre = document.getElementById('nombreBuscar').value;

    if (!nombre) {
        alert("Escribe el nombre de la película");
        return;
    }

    try {
        const resBuscar = await fetch(`/api/movie/name/${nombre}`);
        const data = await resBuscar.json();

        if (!data.success) {
            alert("Película no encontrada");
            return;
        }

        const movie = data.movie;

        // Autollenar formulario
        document.getElementById('movieName').value = movie.name;
        document.getElementById('movieYear').value = movie.year;
        document.getElementById('movieDirector').value = movie.director;
        document.getElementById('movieReview').value = movie.review;
        document.getElementById('movieActors').value = movie.actors.join(',');

        // Mostrar imagen actual si existe
        const imagePreview = document.getElementById('currentImagePreview');
        if (imagePreview) {
            if (movie.imageUrl) {
                imagePreview.innerHTML = `
                    <img src="${movie.imageUrl}" width="100" class="img-thumbnail me-2"> 
                    <small class="text-muted">Imagen actual</small>
                `;
                imagePreview.style.display = 'block';
            } else {
                imagePreview.style.display = 'none';
                imagePreview.innerHTML = '';
            }
        }

        // Guardar ID para usarlo después
        window.idEditar = movie._id;

        // Mostrar caja de edición
        mostrarBusquedaEditar();

        alert("Película cargada, ahora edítala y haz clic en 'Guardar cambios'");

    } catch (error) {
        console.error(error);
        alert("Error al buscar la película");
    }
}

// ================= GUARDAR CAMBIOS (editar con imagen)
async function guardarCambios() {
    if (!window.idEditar) {
        alert("Primero busca una película usando el buscador");
        return;
    }

    const name = document.getElementById('movieName').value;
    const year = parseInt(document.getElementById('movieYear').value);
    const director = document.getElementById('movieDirector').value;
    const review = document.getElementById('movieReview').value;
    const actors = document.getElementById('movieActors').value;
    const imageFile = document.getElementById('movieImage').files[0];

    // Validar campos obligatorios
    if (!name || !year || !director || !review || !actors) {
        alert("Todos los campos son obligatorios");
        return;
    }

    const formData = new FormData();
    formData.append('name', name);
    formData.append('year', year);
    formData.append('director', director);
    formData.append('review', review);
    formData.append('actors', actors);
    if (imageFile) {
        formData.append('image', imageFile);
    }

    try {
        const res = await fetch(`/api/movies/${window.idEditar}`, {
            method: 'PUT',
            body: formData
        });

        const data = await res.json();
        
        if (data.success) {
            alert(data.message);
            limpiarFormulario();
        } else {
            alert(data.message);
        }

    } catch (error) {
        console.error(error);
        alert("Error al conectar con el servidor");
    }
}

// ================= ELIMINAR
async function eliminarResena() {
    const id = window.idEditar;

    if (!id) {
        alert("Primero busca una película para eliminar");
        return;
    }

    if (!confirm("¿Estás seguro de eliminar esta reseña?")) return;

    try {
        const res = await fetch(`/api/movies/${id}`, {
            method: 'DELETE'
        });

        const data = await res.json();
        
        alert(data.message);
        
        if (data.success) {
            limpiarFormulario();
        }

    } catch (error) {
        console.error(error);
        alert("Error al conectar con el servidor");
    }
}

// ================= LIMPIAR FORMULARIO
function limpiarFormulario() {
    // Limpiar campos de texto
    document.getElementById('movieName').value = '';
    document.getElementById('movieYear').value = '';
    document.getElementById('movieDirector').value = '';
    document.getElementById('movieReview').value = '';
    document.getElementById('movieActors').value = '';
    
    // Limpiar input de imagen
    const imageInput = document.getElementById('movieImage');
    if (imageInput) {
        imageInput.value = '';
    }
    
    // Ocultar preview de imagen actual
    const imagePreview = document.getElementById('currentImagePreview');
    if (imagePreview) {
        imagePreview.style.display = 'none';
        imagePreview.innerHTML = '';
    }

    // Limpiar campo de búsqueda si existe
    const nombreBuscar = document.getElementById('nombreBuscar');
    if (nombreBuscar) {
        nombreBuscar.value = '';
    }

    // Limpiar ID de edición
    window.idEditar = null;
}

// NOTA: La función editarDesdeFormulario() ya no es necesaria
// porque ahora usamos guardarCambios() después de buscar