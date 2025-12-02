import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { AuthService } from '../services/auth.service';
import { ReservaService } from '../services/reserva.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage implements OnInit {
  nombreUsuario = 'Usuario';
  fechaActual = new Date();
  reservasCount = 0;
  diasRegistro = 0;
  tieneNotificaciones = false;

  constructor(
    private router: Router,
    private authService: AuthService,
    private reservaService: ReservaService,
    private alertController: AlertController
  ) {}

  async ngOnInit() {
    await this.cargarDatosUsuario();
    await this.cargarEstadisticas();
    this.actualizarFecha();
  }

  private async cargarDatosUsuario() {
    const usuario = this.authService.getUsuarioActual();
    
    if (usuario) {
      this.nombreUsuario = usuario.nombre;
      this.calcularDiasRegistro(usuario.fechaRegistro);
    } else {
      // Fallback a localStorage para compatibilidad
      const usuarioLocal = localStorage.getItem('usuarioActual');
      if (usuarioLocal) {
        try {
          const usuarioParsed = JSON.parse(usuarioLocal);
          this.nombreUsuario = usuarioParsed.nombre || 'Usuario';
          this.calcularDiasRegistro(usuarioParsed.fechaRegistro);
        } catch (error) {
          console.error('Error parseando usuario:', error);
          this.nombreUsuario = localStorage.getItem('registeredUser') || 'Usuario';
        }
      } else {
        this.nombreUsuario = localStorage.getItem('registeredUser') || 'Usuario';
      }
    }
  }

  private async cargarEstadisticas() {
    try {
      const reservas = await this.reservaService.obtenerReservasUsuario();
      this.reservasCount = reservas.length;
      this.tieneNotificaciones = this.reservasCount > 0;
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    }
  }

  private calcularDiasRegistro(fechaRegistro: string) {
    if (fechaRegistro) {
      try {
        const fechaReg = new Date(fechaRegistro);
        const hoy = new Date();
        const diffTime = Math.abs(hoy.getTime() - fechaReg.getTime());
        this.diasRegistro = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      } catch (error) {
        this.diasRegistro = 0;
      }
    }
  }

  private actualizarFecha() {
    setInterval(() => {
      this.fechaActual = new Date();
    }, 60000);
  }

  navegarAReserva() {
    this.router.navigate(['/reserva']);
  }

  navegarAMisReservas() {
    this.router.navigate(['/mis-reservas']);
  }

  navegarAPerfil() {
    this.router.navigate(['/mi-perfil']);
  }

  async cerrarSesion() {
    await this.authService.logout();
  }

  async mostrarInformacion() {
    const alert = await this.alertController.create({
      header: 'Información del Sistema',
      message: `
        <div style="text-align: left;">
          <h4>📚 Sistema de Reservas Bibliotecarias</h4>
          <p><strong>Versión:</strong> 2.0.0</p>
          <p><strong>Funcionalidades:</strong></p>
          <ul>
            <li>Reserva de salas de estudio</li>
            <li>Gestión de reservas activas</li>
            <li>Perfil de usuario personalizado</li>
            <li>Integración con API REST</li>
            <li>Trabajo offline</li>
          </ul>
          <p><strong>Desarrollado por:</strong> Universidad</p>
        </div>
      `,
      buttons: ['Cerrar']
    });

    await alert.present();
  }

  ionViewWillEnter() {
    this.cargarDatosUsuario();
    this.cargarEstadisticas();
  }
}