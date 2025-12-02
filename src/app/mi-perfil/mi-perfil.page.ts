import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AlertController, LoadingController } from '@ionic/angular';
import { AuthService } from '../services/auth.service';
import { ReservaService } from '../services/reserva.service';

@Component({
  selector: 'app-mi-perfil',
  templateUrl: './mi-perfil.page.html',
  styleUrls: ['./mi-perfil.page.scss'],
  standalone: false,
})
export class MiPerfilPage implements OnInit {
  perfilForm: FormGroup;
  usuario: any = {};
  reservasCount: number = 0;
  cargando: boolean = false;
  editando: boolean = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private reservaService: ReservaService,
    private alertController: AlertController,
    private loadingController: LoadingController
  ) {
    this.perfilForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      matricula: ['', [Validators.required]],
      telefono: ['', [Validators.pattern(/^[0-9]{9}$/)]],
      carrera: [''],
      semestre: ['', [Validators.min(1), Validators.max(12)]]
    });
  }

  async ngOnInit() {
    await this.cargarDatosUsuario();
    await this.cargarEstadisticas();
  }

  async cargarDatosUsuario() {
    const usuario = this.authService.getUsuarioActual();
    if (usuario) {
      this.usuario = { ...usuario };
      this.perfilForm.patchValue({
        nombre: usuario.nombre,
        email: usuario.email,
        matricula: usuario.matricula,
        telefono: usuario.telefono || '',
        carrera: usuario.carrera || '',
        semestre: usuario.semestre || ''
      });
      
      // Deshabilitar campos inicialmente
      this.perfilForm.disable();
    }
  }

  async cargarEstadisticas() {
    try {
      const reservas = await this.reservaService.obtenerReservasUsuario();
      this.reservasCount = reservas.length;
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    }
  }

  toggleEdicion() {
    this.editando = !this.editando;
    
    if (this.editando) {
      this.perfilForm.enable();
      // Mantener email como solo lectura
      this.perfilForm.get('email')?.disable();
    } else {
      this.perfilForm.disable();
      this.perfilForm.patchValue(this.usuario);
    }
  }

  async actualizarPerfil() {
    if (this.perfilForm.invalid) {
      this.mostrarAlerta('Error', 'Por favor completa los campos correctamente');
      return;
    }

    this.cargando = true;
    
    const loading = await this.loadingController.create({
      message: 'Actualizando perfil...',
      duration: 3000
    });
    
    await loading.present();

    try {
      const datosActualizados = this.perfilForm.value;
      // Aquí iría la lógica para actualizar en el servidor
      
      // Actualizar localmente
      this.usuario = { ...this.usuario, ...datosActualizados };
      
      setTimeout(() => {
        this.cargando = false;
        loading.dismiss();
        this.mostrarAlerta('Éxito', 'Perfil actualizado correctamente');
        this.toggleEdicion();
      }, 2000);
      
    } catch (error) {
      this.cargando = false;
      loading.dismiss();
      this.mostrarAlerta('Error', 'No se pudo actualizar el perfil');
    }
  }

  async cambiarPassword() {
    const alert = await this.alertController.create({
      header: 'Cambiar Contraseña',
      inputs: [
        {
          name: 'actual',
          type: 'password',
          placeholder: 'Contraseña actual'
        },
        {
          name: 'nueva',
          type: 'password',
          placeholder: 'Nueva contraseña'
        },
        {
          name: 'confirmar',
          type: 'password',
          placeholder: 'Confirmar nueva contraseña'
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Cambiar',
          handler: async (data) => {
            if (data.nueva && data.nueva === data.confirmar) {
              const exito = await this.authService.cambiarPassword(data.nueva);
              
              if (exito) {
                this.mostrarAlerta('Éxito', 'Contraseña cambiada correctamente');
              } else {
                this.mostrarAlerta('Error', 'No se pudo cambiar la contraseña');
              }
            } else {
              this.mostrarAlerta('Error', 'Las contraseñas no coinciden');
            }
          }
        }
      ]
    });

    await alert.present();
  }

  async mostrarHistorial() {
    const reservas = await this.reservaService.obtenerReservasUsuario();
    
    let mensaje = '<div style="text-align: left;">';
    mensaje += `<h4>Historial de Reservas (${reservas.length})</h4>`;
    
    if (reservas.length > 0) {
      reservas.forEach((reserva: any, index: number) => {
        const fecha = new Date(reserva.fechaCreacion).toLocaleDateString();
        mensaje += `
          <p><strong>${index + 1}. ${reserva.titulo || 'Reserva'}</strong></p>
          <p style="margin-left: 15px; color: #666;">
            Fecha: ${fecha}<br>
            Estado: ${reserva.sincronizado ? 'Sincronizada' : 'Pendiente'}
          </p>
        `;
      });
    } else {
      mensaje += '<p>No tienes reservas registradas.</p>';
    }
    
    mensaje += '</div>';

    const alert = await this.alertController.create({
      header: 'Historial',
      message: mensaje,
      buttons: ['Cerrar']
    });

    await alert.present();
  }

  async mostrarAlerta(titulo: string, mensaje: string) {
    const alert = await this.alertController.create({
      header: titulo,
      message: mensaje,
      buttons: ['OK']
    });
    
    await alert.present();
  }

  getDiasRegistro(): number {
    if (this.usuario.fechaRegistro) {
      const fechaReg = new Date(this.usuario.fechaRegistro);
      const hoy = new Date();
      const diffTime = Math.abs(hoy.getTime() - fechaReg.getTime());
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }
    return 0;
  }
}