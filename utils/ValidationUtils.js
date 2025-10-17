export const ValidationUtils = {

  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return {
      isValid: emailRegex.test(email),
      message: emailRegex.test(email) ? '' : 'Email inválido'
    };
  },


  validateUsername(username) {
    if (!username || username.length < 3) {
      return {
        isValid: false,
        message: 'Username deve ter pelo menos 3 caracteres'
      };
    }

    if (username.length > 30) {
      return {
        isValid: false,
        message: 'Username deve ter no máximo 30 caracteres'
      };
    }

    const usernameRegex = /^[a-zA-Z0-9._]+$/;
    if (!usernameRegex.test(username)) {
      return {
        isValid: false,
        message: 'Username pode conter apenas letras, números, pontos e underscores'
      };
    }

    return {
      isValid: true,
      message: ''
    };
  },

  isValidPassword(password) {
    return this.validatePassword(password).isValid;
  },


  validatePassword(password) {
    if (!password || password.length < 6) {
      return {
        isValid: false,
        message: 'Senha deve ter pelo menos 6 caracteres'
      };
    }

    if (password.length > 50) {
      return {
        isValid: false,
        message: 'Senha deve ter no máximo 50 caracteres'
      };
    }

    return {
      isValid: true,
      message: ''
    };
  },


  validateName(name) {
    if (!name || name.trim().length < 2) {
      return {
        isValid: false,
        message: 'Nome deve ter pelo menos 2 caracteres'
      };
    }

    if (name.length > 50) {
      return {
        isValid: false,
        message: 'Nome deve ter no máximo 50 caracteres'
      };
    }

    return {
      isValid: true,
      message: ''
    };
  },


  validateCep(cep) {
    const cleanCep = cep.replace(/\D/g, '');
    
    if (cleanCep.length !== 8) {
      return {
        isValid: false,
        message: 'CEP deve conter 8 dígitos'
      };
    }

    return {
      isValid: true,
      message: ''
    };
  },


  validateRequired(value, fieldName = 'Campo') {
    if (!value || value.toString().trim().length === 0) {
      return {
        isValid: false,
        message: `${fieldName} é obrigatório`
      };
    }

    return {
      isValid: true,
      message: ''
    };
  },


  validateMinLength(value, minLength, fieldName = 'Campo') {
    if (!value || value.length < minLength) {
      return {
        isValid: false,
        message: `${fieldName} deve ter pelo menos ${minLength} caracteres`
      };
    }

    return {
      isValid: true,
      message: ''
    };
  },


  validateMaxLength(value, maxLength, fieldName = 'Campo') {
    if (value && value.length > maxLength) {
      return {
        isValid: false,
        message: `${fieldName} deve ter no máximo ${maxLength} caracteres`
      };
    }

    return {
      isValid: true,
      message: ''
    };
  },


  validateRegistrationForm(formData) {
    const errors = {};

 
    const nameValidation = this.validateName(formData.name);
    if (!nameValidation.isValid) {
      errors.name = nameValidation.message;
    }


    const usernameValidation = this.validateUsername(formData.username);
    if (!usernameValidation.isValid) {
      errors.username = usernameValidation.message;
    }

    const emailValidation = this.validateEmail(formData.email);
    if (!emailValidation.isValid) {
      errors.email = emailValidation.message;
    }


    const passwordValidation = this.validatePassword(formData.password);
    if (!passwordValidation.isValid) {
      errors.password = passwordValidation.message;
    }

 
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Senhas não coincidem';
    }


    if (formData.cep) {
      const cepValidation = this.validateCep(formData.cep);
      if (!cepValidation.isValid) {
        errors.cep = cepValidation.message;
      }
    }


    const requiredAddressFields = ['address', 'number', 'city', 'state'];
    requiredAddressFields.forEach(field => {
      if (!formData[field] || formData[field].trim().length === 0) {
        errors[field] = `${this.getFieldDisplayName(field)} é obrigatório`;
      }
    });

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  },


  validateLoginForm(formData) {
    const errors = {};


    if (!formData.identifier || formData.identifier.trim().length === 0) {
      errors.identifier = 'Email ou username é obrigatório';
    }


    if (!formData.password || formData.password.length === 0) {
      errors.password = 'Senha é obrigatória';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  },

 
  getFieldDisplayName(field) {
    const fieldNames = {
      name: 'Nome',
      username: 'Username',
      email: 'Email',
      password: 'Senha',
      confirmPassword: 'Confirmação de senha',
      cep: 'CEP',
      address: 'Endereço',
      complement: 'Complemento',
      number: 'Número',
      city: 'Cidade',
      state: 'Estado'
    };

    return fieldNames[field] || field;
  }
};

