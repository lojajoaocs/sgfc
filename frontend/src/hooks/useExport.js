import { useState } from 'react';
import { instance } from '../services/axios';
import { toast } from 'react-toastify';

export const useExport = () => {
  const [isExporting, setIsExporting] = useState(false);

  // Helper function to handle file download
  const downloadFile = async (url, params, filename) => {
    try {
      setIsExporting(true);
      
      // Make request with responseType blob to get the file
      const response = await instance.post(url, params, {
        responseType: 'blob'
      });
      
      // Create a blob URL and trigger download
      const blob = new Blob([response.data]);
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      return true;
    } catch (error) {
      console.error(`Error downloading file from ${url}:`, error);
      toast.error('Erro ao baixar o arquivo');
      return false;
    } finally {
      setIsExporting(false);
    }
  };

  // Caixa exports
  const exportCaixaToExcel = async (params, filename = 'registros_caixa.xlsx') => {
    return await downloadFile('registro-caixa/export/excel', params, filename);
  };

  const exportCaixaToPDF = async (params, filename = 'registros_caixa.pdf') => {
    return await downloadFile('registro-caixa/export/pdf', params, filename);
  };

  // Ponto Extra exports
  const exportPontoExtraToExcel = async (params, filename = 'registros_ponto_extra.xlsx') => {
    return await downloadFile('registro-caixa-ponto-extra/export/excel', params, filename);
  };

  const exportPontoExtraToPDF = async (params, filename = 'registros_ponto_extra.pdf') => {
    return await downloadFile('registro-caixa-ponto-extra/export/pdf', params, filename);
  };

  // Venda Corporativa exports
  const exportVendaCorporativaToExcel = async (params, filename = 'registros_venda_corporativa.xlsx') => {
    return await downloadFile('registro-caixa-venda-corporativa/export/excel', params, filename);
  };

  const exportVendaCorporativaToPDF = async (params, filename = 'registros_venda_corporativa.pdf') => {
    return await downloadFile('registro-caixa-venda-corporativa/export/pdf', params, filename);
  };

  // Metas exports
  const exportMetasToExcel = async (params, filename = 'metas.xlsx') => {
    return await downloadFile('meta/export/excel', params, filename);
  };

  const exportMetasToPDF = async (params, filename = 'metas.pdf') => {
    return await downloadFile('meta/export/pdf', params, filename);
  };

  // Metas Individuais exports
  const exportMetasIndividuaisToExcel = async (params, filename = 'metas_individuais.xlsx') => {
    return await downloadFile('meta-individual/export/excel', params, filename);
  };
  
  const exportMetasIndividuaisToPDF = async (params, filename = 'metas_individuais.pdf') => {
    return await downloadFile('meta-individual/export/pdf', params, filename);
  };

  // Campanhas exports
  const exportCampanhasToExcel = async (params, filename = 'campanhas.xlsx') => {
    return await downloadFile('campanha/export/excel', params, filename);
  };

  const exportCampanhasToPDF = async (params, filename = 'campanhas.pdf') => {
    return await downloadFile('campanha/export/pdf', params, filename);
  };

  // Lojas exports
  const exportLojasToExcel = async (params, filename = 'lojas.xlsx') => {
    return await downloadFile('loja/export/excel', params, filename);
  };

  const exportLojasToPDF = async (params, filename = 'lojas.pdf') => {
    return await downloadFile('loja/export/pdf', params, filename);
  };

  // Usuarios exports
  const exportUsuariosToExcel = async (params, filename = 'usuarios.xlsx') => {
    return await downloadFile('user/export/excel', params, filename);
  };

  const exportUsuariosToPDF = async (params, filename = 'usuarios.pdf') => {
    return await downloadFile('user/export/pdf', params, filename);
  };

  return {
    isExporting,
    // Caixa exports
    exportCaixaToExcel,
    exportCaixaToPDF,
    // Ponto Extra exports
    exportPontoExtraToExcel,
    exportPontoExtraToPDF,
    // Venda Corporativa exports
    exportVendaCorporativaToExcel,
    exportVendaCorporativaToPDF,
    // Metas exports
    exportMetasToExcel,
    exportMetasToPDF,
    // Metas Individuais exports
    exportMetasIndividuaisToExcel,
    exportMetasIndividuaisToPDF,
    // Campanhas exports
    exportCampanhasToExcel,
    exportCampanhasToPDF,
    // Lojas exports
    exportLojasToExcel,
    exportLojasToPDF,
    // Usuarios exports
    exportUsuariosToExcel,
    exportUsuariosToPDF
  };
};
