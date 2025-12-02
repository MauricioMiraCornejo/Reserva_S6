import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { Storage } from '@ionic/storage-angular';

@Component({
  selector: 'app-registro',
  templateUrl: './registro.page.html',
  styleUrls: ['./registro.page.scss'],
  standalone: false,
})
export class RegistroPage implements OnInit {
  registroForm: FormGroup;
  cargando: boolean = false;
  mensaje: string = '';
  registroExitoso: boolean = false;
  showPassword: boolean = false;
  showConfirmPassword: boolean = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private alertController: AlertController,
    private storage: Storage
  ) {
    this.registroForm = this.createForm();
  }

  async ngOnInit() {
    // Asegurar que el storage esté inicializado
    try {
      await this.storage.create();
      console.log('Storage inicializado en registro');
    } catch (error) {
      console.error('Error inicializando storage en registro:', error);
    }
  }

  private createForm(): FormGroup {
    return this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      matricula: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]+$/)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
      terminos: [false, [Validators.requiredTrue]]
    }, { validators: this.passwordMatchValidator });
  }

  private passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');
    
    if (password && confirmPassword && password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    
    return null;
  }

  async registrar() {
    console.log('=== INICIANDO REGISTRO ===');
    
    // Marcar todos los campos como touched para mostrar errores
    this.marcarControlesComoSucios();
    
    if (this.registroForm.invalid) {
      console.log('Formulario inválido:', this.registroForm.errors);
      await this.mostrarAlerta('Error', 'Por favor completa todos los campos correctamente');
      return;
    }

    this.cargando = true;
    const formData = this.registroForm.value;
    console.log('Datos del formulario:', formData);

    try {
      // Verificar si el storage funciona
      try {
        await this.storage.set('test_key', 'test_value');
        const testValue = await this.storage.get('test_key');
        console.log('Test storage OK:', testValue);
      } catch (storageError) {
        console.error('Error en test storage:', storageError);
      }

      // Obtener usuarios existentes
      let usuarios: any[] = [];
      try {
        const usuariosStorage = await this.storage.get('usuarios');
        console.log('Usuarios del storage:', usuariosStorage);
        
        if (usuariosStorage && Array.isArray(usuariosStorage)) {
          usuarios = usuariosStorage;
        } else if (usuariosStorage) {
          // Si no es array pero existe, crear array
          usuarios = [usuariosStorage];
        }
      } catch (error) {
        console.error('Error obteniendo usuarios:', error);
      }

      console.log('Total usuarios encontrados:', usuarios.length);

      // Validar si el email ya existe
      const usuarioExistente = usuarios.find((u: any) => u.email === formData.email);
      
      if (usuarioExistente) {
        console.log('Usuario ya existe:', usuarioExistente);
        this.mostrarMensaje('Este correo electrónico ya está registrado', false);
        this.cargando = false;
        return;
      }

      // Crear nuevo usuario
      const nuevoUsuario = {
        id: Date.now(),
        nombre: formData.nombre,
        email: formData.email,
        matricula: formData.matricula,
        password: formData.password, // Guardar sin encriptar para compatibilidad
        fechaRegistro: new Date().toISOString(),
        activo: true,
        rol: 'estudiante',
        telefono: '',
        carrera: '',
        semestre: 1
      };

      console.log('Nuevo usuario creado:', nuevoUsuario);

      // Agregar a la lista de usuarios
      usuarios.push(nuevoUsuario);
      
      // Guardar usuarios en storage
      try {
        await this.storage.set('usuarios', usuarios);
        console.log('Usuarios guardados en storage');
      } catch (saveError) {
        console.error('Error guardando usuarios en storage:', saveError);
      }

      // Guardar usuario actual en storage
      try {
        await this.storage.set('usuarioActual', nuevoUsuario);
        console.log('Usuario actual guardado en storage');
      } catch (currentError) {
        console.error('Error guardando usuario actual en storage:', currentError);
      }

      // GUARDAR EN LOCALSTORAGE PARA COMPATIBILIDAD
      // 1. Guardar usuario actual
      localStorage.setItem('usuarioActual', JSON.stringify(nuevoUsuario));
      console.log('Usuario actual guardado en localStorage');
      
      // 2. Guardar para login básico (compatibilidad con código existente)
      localStorage.setItem('registeredUser', nuevoUsuario.email);
      localStorage.setItem('registeredPass', nuevoUsuario.password);
      console.log('Credenciales básicas guardadas en localStorage');
      
      // 3. Guardar lista de usuarios en localStorage
      const usuariosLocal = JSON.parse(localStorage.getItem('usuarios') || '[]');
      usuariosLocal.push(nuevoUsuario);
      localStorage.setItem('usuarios', JSON.stringify(usuariosLocal));
      console.log('Lista de usuarios guardada en localStorage');

      this.mostrarMensaje('¡Registro exitoso! Redirigiendo al inicio...', true);
      console.log('Registro completado exitosamente');
      
      // Redirigir después de 2 segundos
      setTimeout(() => {
        this.router.navigate(['/home']);
      }, 2000);

    } catch (error: any) {
      console.error('ERROR EN REGISTRO:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      
      // Intentar registro solo con localStorage como fallback
      try {
        console.log('Intentando registro fallback con localStorage...');
        
        const nuevoUsuario = {
          id: Date.now(),
          nombre: formData.nombre,
          email: formData.email,
          matricula: formData.matricula,
          password: formData.password,
          fechaRegistro: new Date().toISOString(),
          activo: true,
          rol: 'estudiante'
        };
        
        localStorage.setItem('usuarioActual', JSON.stringify(nuevoUsuario));
        localStorage.setItem('registeredUser', nuevoUsuario.email);
        localStorage.setItem('registeredPass', nuevoUsuario.password);
        
        const usuariosLocal = JSON.parse(localStorage.getItem('usuarios') || '[]');
        usuariosLocal.push(nuevoUsuario);
        localStorage.setItem('usuarios', JSON.stringify(usuariosLocal));
        
        console.log('Registro fallback exitoso');
        this.mostrarMensaje('¡Registro completado! Redirigiendo...', true);
        
        setTimeout(() => {
          this.router.navigate(['/home']);
        }, 2000);
        
      } catch (fallbackError) {
        console.error('Error en registro fallback:', fallbackError);
        this.mostrarMensaje('Error al registrar. Por favor intenta nuevamente.', false);
      }
      
    } finally {
      this.cargando = false;
    }
  }

  private marcarControlesComoSucios() {
    Object.keys(this.registroForm.controls).forEach(key => {
      const control = this.registroForm.get(key);
      control?.markAsTouched();
    });
  }

  private mostrarMensaje(texto: string, exito: boolean) {
    this.mensaje = texto;
    this.registroExitoso = exito;
    
    if (!exito) {
      setTimeout(() => {
        this.mensaje = '';
      }, 5000);
    }
  }

  async mostrarTerminos(event: Event) {
    event.preventDefault();
    
    const alert = await this.alertController.create({
      header: 'Términos y Condiciones',
      message: `
        <div style="text-align: left;">
          <h4>1. Aceptación de Términos</h4>
          <p>Al registrarte, aceptas nuestros términos y condiciones de uso.</p>
          
          <h4>2. Uso de Datos</h4>
          <p>Tus datos serán utilizados exclusivamente para el sistema de reservas bibliotecarias.</p>
          
          <h4>3. Privacidad</h4>
          <p>Garantizamos la protección de tus datos personales según la ley de protección de datos.</p>
          
          <h4>4. Responsabilidades</h4>
          <p>Eres responsable del uso adecuado de tu cuenta y reservas.</p>
        </div>
      `,
      buttons: [
        {
          text: 'Aceptar',
          role: 'accept'
        }
      ]
    });

    await alert.present();
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  async mostrarAlerta(titulo: string, mensaje: string) {
    const alert = await this.alertController.create({
      header: titulo,
      message: mensaje,
      buttons: ['OK']
    });
    
    await alert.present();
  }
}