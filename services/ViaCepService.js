class ViaCepService {
  static async getAddressByCep(cep) {
    try {
      const cleanCep = cep.replace(/\D/g, '');
      
      if (cleanCep.length !== 8) {
        return {
          success: false,
          error: 'CEP deve conter 8 dígitos'
        };
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.erro) {
        return {
          success: false,
          error: 'CEP não encontrado'
        };
      }

      return {
        success: true,
        address: {
          cep: data.cep,
          street: data.logradouro,
          neighborhood: data.bairro,
          city: data.localidade,
          state: data.uf,
          complement: data.complemento || '',
        }
      };
    } catch (error) {
      console.error('Error fetching address:', error);
      
      if (error.name === 'AbortError') {
        return {
          success: false,
          error: 'Tempo limite excedido. Tente novamente.'
        };
      }
      
      if (error.message.includes('Network request failed') || error.message.includes('Failed to fetch')) {
        return {
          success: false,
          error: 'Erro de conexão. Verifique sua internet e tente novamente.'
        };
      }
      
      return {
        success: false,
        error: 'Erro ao buscar endereço. Tente novamente.'
      };
    }
  }

  static formatCep(cep) {
    const cleanCep = cep.replace(/\D/g, '');
    
    if (cleanCep.length <= 5) {
      return cleanCep;
    }
    
    return `${cleanCep.slice(0, 5)}-${cleanCep.slice(5, 8)}`;
  }

  static validateCep(cep) {
    const cleanCep = cep.replace(/\D/g, '');
    return cleanCep.length === 8;
  }
}

export default ViaCepService;
