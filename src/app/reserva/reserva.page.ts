import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Geolocation } from '@capacitor/geolocation';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

@Component({
  selector: 'app-reserva',
  templateUrl: './reserva.page.html',
  styleUrls: ['./reserva.page.scss'],
  standalone: false,
})
export class ReservaPage implements OnInit {
  nombreSala: string = 'Sala de Reuniones';
  fechaSeleccionada: string = new Date().toISOString();
  fechaMinima: string = new Date().toISOString();
  fechaMaxima: string = new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString();
  
  horasDisponibles: string[] = [
    '09:00 - 10:00',
    '11:30 - 12:30',
    '15:00 - 16:00'
  ];

  fotoBase64: string = '';

  constructor(private router: Router) {}

  ngOnInit() {}

  async reservar(hora: string) {
    const usuarioActual = localStorage.getItem('registeredUser');
    
    if (!usuarioActual) {
      console.error('No hay usuario logueado');
      return;
    }

    const ubicacion = await this.obtenerUbicacion();

    const reserva = {
      usuario: usuarioActual,
      sala: this.nombreSala,
      fecha: this.fechaSeleccionada,
      hora: hora,
      fechaReserva: new Date().toISOString(),
      ubicacion,
      foto: this.fotoBase64
    };

    const reservas = JSON.parse(localStorage.getItem('reservas') || '[]');
    reservas.push(reserva);
    localStorage.setItem('reservas', JSON.stringify(reservas));

    console.log('Reserva guardada:', reserva);
  }

  async obtenerUbicacion() {
    try {
      const position = await Geolocation.getCurrentPosition();
      return {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };
    } catch (error) {
      console.error('No se pudo obtener la ubicación', error);
      return null;
    }
  }

  async tomarFoto() {
    try {
      const image = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera
      });

      this.fotoBase64 = image.dataUrl!;
      console.log('Foto capturada');
    } catch (error) {
      console.error('No se pudo acceder a la cámara', error);
    }
  }

  irAHome() {
    this.router.navigate(['/home']);
  }
}




