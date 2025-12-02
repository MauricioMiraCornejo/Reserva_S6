import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, LoadingController } from '@ionic/angular';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  standalone: false,
})
export class LoginPage {
  username = '';
  password = '';
  message = '';
  showPassword = false;
  isLoading = false;

  constructor(
    private router: Router,
    private authService: AuthService,
    private alertController: AlertController,
    private loadingController: LoadingController
  ) {}

  async login() {
    if (!this.username || !this.password) {
      await this.mostrarAlerta('Error', 'Por favor completa todos los campos');
      return;
    }

    this.isLoading = true;
    
    try {
      const exito = await this.authService.login(this.username, this.password);
      
      if (exito) {
        this.message = '¡Inicio de sesión exitoso!';
        
        const loading = await this.loadingController.create({
          message: 'Cargando...',
          duration: 1000
        });
        
        await loading.present();
        
        setTimeout(() => {
          this.router.navigate(['/home']);
        }, 1000);
        
      } else {
        await this.mostrarAlerta('Error', 'Credenciales incorrectas. Verifica tu email y contraseña.');
      }
      
    } catch (error) {
      console.error('Error en login:', error);
      await this.mostrarAlerta('Error', 'Ocurrió un error. Intenta nuevamente.');
      
    } finally {
      this.isLoading = false;
    }
  }

  async mostrarAlerta(titulo: string, mensaje: string) {
    const alert = await this.alertController.create({
      header: titulo,
      message: mensaje,
      buttons: ['OK']
    });
    
    await alert.present();
  }

  irARegistro() {
    this.router.navigate(['/registro']);
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  async olvidePassword() {
    const alert = await this.alertController.create({
      header: 'Recuperar Contraseña',
      inputs: [
        {
          name: 'email',
          type: 'email',
          placeholder: 'Ingresa tu correo electrónico'
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Enviar',
          handler: (data) => {
            if (data.email) {
              this.mostrarAlerta('Éxito', 'Se ha enviado un correo para recuperar tu contraseña.');
            }
          }
        }
      ]
    });
    
    await alert.present();
  }
}