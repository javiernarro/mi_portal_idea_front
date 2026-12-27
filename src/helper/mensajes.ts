import Swal from './swal'

export const mensajeOk = (payload: string) => {
  Swal.fire({
    position: 'top-end',
    icon: 'success',
    title: payload,
    showConfirmButton: false,
    timer: 1500,
  })
}

export const mensajeOkClick = (payload: string) => {
  Swal.fire({
    title: payload,
    icon: 'success',
    draggable: true,
  })
}

export const mensajeError = (payload: string | undefined) => {
  Swal.fire({
    icon: 'error',
    title: 'No se pudo completar',
    text: payload,
  })
}

export const mensajeWarning = (payload: string | undefined) => {
  Swal.fire({
    icon: 'warning',
    title: 'Atención',
    text: payload,
  })
}

export const pregunta = (
  title: string,
  text: string,
  confirmButtonText: string = 'Aceptar',
  cancelButtonText: string = 'Cancelar',
) => {
  return new Promise((resolve) => {
    Swal.fire({
      title,
      text,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#283d98',
      cancelButtonColor: '#d33',
      confirmButtonText,
      cancelButtonText,
    }).then((result) => {
      if (result.isConfirmed) {
        resolve(true)
      }
    })
  })
}

export const observaciones = (title: string) => {
  return new Promise((resolve) => {
    Swal.fire({
      title,
      input: 'text',
      inputAttributes: {
        autocapitalize: 'off',
      },
      showCancelButton: true,
      confirmButtonColor: '#283d98',
      confirmButtonText: 'Aceptar',
      cancelButtonColor: '#d33',
      cancelButtonText: 'Cancelar',
      showLoaderOnConfirm: false,
      preConfirm: async (comentarios) => {
        if (comentarios == '') {
          Swal.showValidationMessage(`Debes ingresar observaciones`)
        }
      },
    }).then((result) => {
      if (result.isConfirmed) {
        resolve(result.value)
      }
    })
  })
}

/** Pide la contraseña de la cuenta para confirmar una acción delicada; null si se cancela. */
export const pedirPassword = async (title: string, text: string): Promise<string | null> => {
  const r = await Swal.fire({
    title,
    text,
    input: 'password',
    inputAttributes: { autocomplete: 'current-password', autocapitalize: 'off', maxlength: '128' },
    showCancelButton: true,
    confirmButtonColor: '#283d98',
    confirmButtonText: 'Confirmar',
    cancelButtonColor: '#d33',
    cancelButtonText: 'Cancelar',
    preConfirm: (valor) => {
      if (!valor) Swal.showValidationMessage('Escribe tu contraseña')
      return valor
    },
  })
  return r.isConfirmed && r.value ? String(r.value) : null
}
