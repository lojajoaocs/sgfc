import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import Loading from "../Loading";
import { toast } from "react-toastify";
import { FaTimes, FaEdit, FaKey, FaPlus, FaTrash, FaFileUpload, FaEye, FaEyeSlash, FaCheck } from 'react-icons/fa';
import { errorToastObject } from "../../utils/toastObject";
import AuthorizationModal from "./AuthorizationModal";
import ComprovanteModal from "./ComprovanteModal"; // Import the existing modal for image preview
import { useLojas } from "../../hooks/useLojas";
import { usePermissions } from "../../hooks/usePermissions";
import useUsuarios from "../../hooks/useUsuarios";
import { useFuncoes } from "../../hooks/useFuncoes";
import { usePontoExtra } from "../../hooks/usePontoExtra";
import { useVendaCorporativa } from "../../hooks/useVendaCorporativa";
import { haveUserRecordsChanged } from "../../utils/recordComparison";
import ProfileImage from '../common/ProfileImage';

export default function UserProfileModal({ userId = '', isOpen, onClose, onSave }) {
  const {
    useUserById,
    createColaborador,
    updateColaborador,
    updatePassword,
    deleteProfileImage,
    useProfileImageUrl
  } = useUsuarios();

  const { lojas, isLoading: isLoadingStores } = useLojas();
  const { funcoes, isLoading: isLoadingFunctions } = useFuncoes();
  const { isAdmin, user: currentUser, checkPermission } = usePermissions();
  const { pontosExtras = [], isLoading: isLoadingPontosExtras } = usePontoExtra();
  const { vendasCorporativas = [], isLoading: isLoadingVendasCorporativas } = useVendaCorporativa();

  // Active tab state
  const [activeTab, setActiveTab] = useState('stores');

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    fullName: '',
    ativo: true,
    profile_img: '',
    loja_padrao_id: '',
    capacidades: [],
    colaboradores: [],
  });

  const { data: userDataFromHook, isLoading: isLoadingUser, refetch: refetchUser } = useUserById(userId);
  const [userData, setUserData] = useState(null);
  const [isNewUser, setIsNewUser] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isDeletingImage, setIsDeletingImage] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Authorization modal state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Image preview modal state
  const [isImagePreviewModalOpen, setIsImagePreviewModalOpen] = useState(false);

  // Password fields
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [newUserPassword, setNewUserPassword] = useState('');
  const [confirmNewUserPassword, setConfirmNewUserPassword] = useState('');
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
    newUser: false,
    confirmNewUser: false,
  });

  // Store assignments
  const [userStores, setUserStores] = useState([]);
  const [userPontosExtras, setUserPontosExtras] = useState([]);
  const [userVendasCorporativas, setUserVendasCorporativas] = useState([]);
  const [selectedStore, setSelectedStore] = useState('');
  const [selectedFunction, setSelectedFunction] = useState('');
  const [selectedPontoExtra, setSelectedPontoExtra] = useState('');
  const [selectedVendaCorporativa, setSelectedVendaCorporativa] = useState('');
  const [rawColaboradores, setRawColaboradores] = useState([]);
  const [rawPontosExtrasColaboradores, setRawPontosExtrasColaboradores] = useState([]);
  const [rawVendasCorporativasColaboradores, setRawVendasCorporativasColaboradores] = useState([]);

  // Profile image
  const [profileImage, setProfileImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [profileImageId, setProfileImageId] = useState('');
  const { data: profileImageUrl } = useProfileImageUrl(profileImageId);
  const fileInputRef = useRef(null);

  // Combined loading state
  const isLoadingAll = isLoadingStores || isLoadingFunctions || isLoadingUser ||
    isSubmitting || isUpdating || isCreating || isDeletingImage ||
    isUpdatingPassword || isLoadingPontosExtras || isLoadingVendasCorporativas;

  const canEditOtherUserImages = useMemo(() => {
    // Check if editing own profile or has necessary permissions
    return !userId || userId === currentUser?.id || checkPermission(['ADMIN', 'ALL-USERS']);
  }, [userId, currentUser, checkPermission]);

  const canManageAuthorizations = useMemo(() => {
    return checkPermission(['ADMIN', 'MANAGE-AUTHORIZATION', 'ALL-AUTHORIZATION']);
  }, [checkPermission]);

  // Reset form
  const resetForm = useCallback(() => {
    setFormData({
      username: '',
      email: '',
      fullName: '',
      ativo: true,
      profile_img: '',
      loja_padrao_id: '',
      capacidades: [],
      colaboradores: [],
    });
    setUserStores([]);
    setUserPontosExtras([]);
    setUserVendasCorporativas([]);
    setRawColaboradores([]);
    setRawPontosExtrasColaboradores([]);
    setRawVendasCorporativasColaboradores([]);
    setImagePreview('');
    setProfileImage(null);
    setProfileImageId('');
    setNewUserPassword('');
    setConfirmNewUserPassword('');
    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
    setShowPassword({
      current: false,
      new: false,
      confirm: false,
      newUser: false,
      confirmNewUser: false,
    });
    setShowPasswordFields(false);
    setActiveTab('stores');
  }, []);

  // Fetch user data if userId is provided
  useEffect(() => {
    if (!userId) {
      setIsNewUser(true);
      resetForm();
      return;
    }

    if (isOpen) {
      // Reset image states when opening modal for different user
      setImagePreview('');
      setProfileImage(null);
      setProfileImageId('');
      
      // Trigger a refetch when the modal opens
      refetchUser();
    }
  }, [userId, isOpen, refetchUser, resetForm]);

  useEffect(() => {
    if (userDataFromHook) {
      setUserData(userDataFromHook);
      setIsNewUser(false);
    }
  }, [userDataFromHook]);

  // Reset image states when userId changes
  useEffect(() => {
    setImagePreview('');
    setProfileImage(null);
    setProfileImageId('');
  }, [userId]);

  // Update form data when userData changes
  useEffect(() => {
    if (userData) {
      setFormData({
        username: userData.username || '',
        email: userData.email || '',
        fullName: userData.fullName || '',
        ativo: userData.ativo ?? true,
        profile_img: userData.profile_img || '',
        loja_padrao_id: userData.loja_padrao_id || '',
        capacidades: userData.capacidades || [],
        colaboradores: userData.colaboradores || [],
      });

      if (userData.profile_img) {
        // If it's a full URL
        if (userData.profile_img.includes('http')) {
          setImagePreview(userData.profile_img);
        } else {
          // It's a Cloudinary public ID - set it to fetch via the hook
          setProfileImageId(userData.profile_img);
        }
      }

      setRawColaboradores(userData.colaboradores || []);
      setRawPontosExtrasColaboradores(userData.pontosExtrasColaboradores || []);
      setRawVendasCorporativasColaboradores(userData.vendasCorporativasColaboradores || []);
    }
  }, [userData]);

  // Update image preview when profileImageUrl changes
  useEffect(() => {
    if (profileImageUrl) {
      setImagePreview(profileImageUrl);
    }
  }, [profileImageUrl]);

  // Transform raw colaboradores data into userStores format
  useEffect(() => {
    if (rawColaboradores.length > 0 && lojas.length > 0 && funcoes.length > 0) {
      const transformedStores = rawColaboradores.map(col => {
        const store = lojas.find(s => s.id === col.loja_id) || {};
        const func = funcoes.find(f => f.id === col.funcao_id) || {};

        return {
          store_id: col.loja_id,
          function_id: col.funcao_id,
          storeName: store.nome || '',
          storeCode: store.codigo || '',
          functionName: func.nome || '',
          functionCode: func.codigo || '',
          isDefault: col.loja_id === userData?.loja_padrao_id
        };
      });

      setUserStores(transformedStores);
    }
  }, [lojas, funcoes, rawColaboradores, userData]);

  // Transform raw pontosExtrasColaboradores data into userPontosExtras format
  useEffect(() => {
    if (rawPontosExtrasColaboradores.length > 0 && pontosExtras.length > 0 && funcoes.length > 0) {
      const transformedPontosExtras = rawPontosExtrasColaboradores.map(col => {
        const pontoExtra = pontosExtras.find(p => p.id === col.ponto_extra_id) || {};
        const func = funcoes.find(f => f.id === col.funcao_id) || {};

        return {
          ponto_extra_id: col.ponto_extra_id,
          function_id: col.funcao_id,
          pontoExtraName: pontoExtra.nome || '',
          functionName: func.nome || '',
          functionCode: func.codigo || '',
        };
      });

      setUserPontosExtras(transformedPontosExtras);
    }
  }, [pontosExtras, funcoes, rawPontosExtrasColaboradores]);

  // Transform raw vendasCorporativasColaboradores data into userVendasCorporativas format
  useEffect(() => {
    if (rawVendasCorporativasColaboradores.length > 0 && vendasCorporativas.length > 0 && funcoes.length > 0) {
      const transformedVendasCorporativas = rawVendasCorporativasColaboradores.map(col => {
        const vendaCorporativa = vendasCorporativas.find(v => v.id === col.venda_corporativa_id) || {};
        const func = funcoes.find(f => f.id === col.funcao_id) || {};

        return {
          venda_corporativa_id: col.venda_corporativa_id,
          function_id: col.funcao_id,
          vendaCorporativaName: vendaCorporativa.nome || '',
          functionName: func.nome || '',
          functionCode: func.codigo || '',
        };
      });

      setUserVendasCorporativas(transformedVendasCorporativas);
    }
  }, [vendasCorporativas, funcoes, rawVendasCorporativasColaboradores]);

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Handle password input changes
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Toggle password visibility
  const togglePasswordVisibility = (field) => {
    setShowPassword(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  // Handle file input change
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file', errorToastObject);
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size should be less than 2MB', errorToastObject);
      return;
    }

    setProfileImage(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Handle file upload button click
  const handleUploadClick = () => {
    if (!canEditOtherUserImages) {
      toast.warning('Você não tem permissão para alterar a imagem de outro usuário');
      return;
    }
    fileInputRef.current.click();
  };

  // Handle remove image
  const handleRemoveImage = async () => {

    if (!canEditOtherUserImages) {
      toast.warning('Você não tem permissão para remover a imagem de outro usuário');
      return;
    }

    if (isNewUser || !userData?.profile_img) {
      // Just clear the preview for new users or users without an image
      setProfileImage(null);
      setImagePreview('');
      setProfileImageId('');
      return;
    }

    // For existing users with an image, delete it from the server
    try {
      setIsDeletingImage(true);
      await deleteProfileImage(userId);
      setProfileImage(null);
      setImagePreview('');
      setProfileImageId('');
      toast.success('Profile image removed');
    } catch (error) {
      console.error('Error removing profile image:', error);
      toast.error('Failed to remove profile image', errorToastObject);
    } finally {
      setIsDeletingImage(false);
    }
  };

  // Handle view image
  const handleViewImage = () => {
    if (imagePreview || profileImageUrl) {
      setIsImagePreviewModalOpen(true);
    }
  };

  // Handle add store
  const handleAddStore = () => {
    if (!selectedStore || !selectedFunction) {
      toast.error('Please select both a store and a function', errorToastObject);
      return;
    }

    const storeExists = userStores.some(item => item.store_id === selectedStore);
    if (storeExists) {
      toast.error('This store is already assigned to the user', errorToastObject);
      return;
    }

    const store = lojas.find(s => s.id === selectedStore) || {};
    const func = funcoes.find(f => f.id === selectedFunction) || {};

    const newStore = {
      store_id: selectedStore,
      function_id: selectedFunction,
      storeName: store.nome || '',
      storeCode: store.codigo || '',
      functionName: func.nome || '',
      functionCode: func.codigo || '',
      isDefault: userStores.length === 0 // First store is default
    };

    setUserStores(prev => [...prev, newStore]);
    setSelectedStore('');
    setSelectedFunction('');
  };

  // Handle add ponto extra
  const handleAddPontoExtra = () => {
    if (!selectedPontoExtra || !selectedFunction) {
      toast.error('Please select both a ponto extra and a function', errorToastObject);
      return;
    }

    const pontoExtraExists = userPontosExtras.some(item => item.ponto_extra_id === selectedPontoExtra);
    if (pontoExtraExists) {
      toast.error('This ponto extra is already assigned to the user', errorToastObject);
      return;
    }

    const pontoExtra = pontosExtras.find(p => p.id === selectedPontoExtra) || {};
    const func = funcoes.find(f => f.id === selectedFunction) || {};

    const newPontoExtra = {
      ponto_extra_id: selectedPontoExtra,
      function_id: selectedFunction,
      pontoExtraName: pontoExtra.nome || '',
      functionName: func.nome || '',
      functionCode: func.codigo || '',
    };

    setUserPontosExtras(prev => [...prev, newPontoExtra]);
    setSelectedPontoExtra('');
    setSelectedFunction('');
  };

  // Handle add venda corporativa
  const handleAddVendaCorporativa = () => {
    if (!selectedVendaCorporativa || !selectedFunction) {
      toast.error('Please select both a venda corporativa and a function', errorToastObject);
      return;
    }

    const vendaCorporativaExists = userVendasCorporativas.some(item => item.venda_corporativa_id === selectedVendaCorporativa);
    if (vendaCorporativaExists) {
      toast.error('This venda corporativa is already assigned to the user', errorToastObject);
      return;
    }

    const vendaCorporativa = vendasCorporativas.find(v => v.id === selectedVendaCorporativa) || {};
    const func = funcoes.find(f => f.id === selectedFunction) || {};

    const newVendaCorporativa = {
      venda_corporativa_id: selectedVendaCorporativa,
      function_id: selectedFunction,
      vendaCorporativaName: vendaCorporativa.nome || '',
      functionName: func.nome || '',
      functionCode: func.codigo || '',
    };

    setUserVendasCorporativas(prev => [...prev, newVendaCorporativa]);
    setSelectedVendaCorporativa('');
    setSelectedFunction('');
  };

  // Handle remove store
  const handleRemoveStore = (storeId) => {
    const updatedStores = userStores.filter(item => item.store_id !== storeId);

    // If we removed the default store and there are other stores, make the first one default
    if (userStores.find(s => s.store_id === storeId)?.isDefault && updatedStores.length > 0) {
      updatedStores[0].isDefault = true;
    }

    setUserStores(updatedStores);
  };

  // Handle remove ponto extra
  const handleRemovePontoExtra = (pontoExtraId) => {
    setUserPontosExtras(prev => prev.filter(item => item.ponto_extra_id !== pontoExtraId));
  };

  // Handle remove venda corporativa
  const handleRemoveVendaCorporativa = (vendaCorporativaId) => {
    setUserVendasCorporativas(prev => prev.filter(item => item.venda_corporativa_id !== vendaCorporativaId));
  };

  // Handle set default store
  const handleSetDefaultStore = (storeId) => {
    setUserStores(prev => prev.map(item => ({
      ...item,
      isDefault: item.store_id === storeId
    })));
  };

  // Check if form has changes
  const checkForChanges = () => {
    if (isNewUser) return true; // Always submit for new users

    // Compare basic user data
    const originalData = {
      username: userData?.username || '',
      email: userData?.email || '',
      fullName: userData?.fullName || '',
      ativo: userData?.ativo ?? true,
      loja_padrao_id: userData?.loja_padrao_id || '',
    };

    const currentData = {
      username: formData.username,
      email: formData.email,
      fullName: formData.fullName,
      ativo: formData.ativo,
      loja_padrao_id: userStores.find(s => s.isDefault)?.store_id || '',
    };

    // Check if basic user data has changed
    const basicDataChanged = haveUserRecordsChanged(currentData, originalData);

    // Check if store assignments have changed
    const storeAssignmentsChanged = checkStoreAssignmentsChanged();

    // Check if ponto extra assignments have changed
    const pontoExtraAssignmentsChanged = checkPontoExtraAssignmentsChanged();

    // Check if venda corporativa assignments have changed
    const vendaCorporativaAssignmentsChanged = checkVendaCorporativaAssignmentsChanged();

    return basicDataChanged || storeAssignmentsChanged || pontoExtraAssignmentsChanged || vendaCorporativaAssignmentsChanged;
  };

  // Check if store assignments have changed
  const checkStoreAssignmentsChanged = () => {
    if (!userData?.colaboradores) return true;

    // If number of stores changed
    if (userData.colaboradores.length !== userStores.length) return true;

    // Create a map of original store assignments
    const originalStoreMap = new Map();
    userData.colaboradores.forEach(col => {
      originalStoreMap.set(col.loja_id, {
        funcao_id: col.funcao_id,
        isDefault: col.loja_id === userData.loja_padrao_id
      });
    });

    // Check if any store assignment changed
    for (const store of userStores) {
      const originalStore = originalStoreMap.get(store.store_id);

      // If store wasn't originally assigned or function changed or default status changed
      if (!originalStore ||
        originalStore.funcao_id !== store.function_id ||
        originalStore.isDefault !== store.isDefault) {
        return true;
      }
    }

    return false;
  };

  // Check if ponto extra assignments have changed
  const checkPontoExtraAssignmentsChanged = () => {
    if (!userData?.pontosExtrasColaboradores) return userPontosExtras.length > 0;

    // If number of pontos extras changed
    if (userData.pontosExtrasColaboradores.length !== userPontosExtras.length) return true;

    // Create a map of original ponto extra assignments
    const originalPontoExtraMap = new Map();
    userData.pontosExtrasColaboradores.forEach(col => {
      originalPontoExtraMap.set(col.ponto_extra_id, {
        funcao_id: col.funcao_id
      });
    });

    // Check if any ponto extra assignment changed
    for (const pontoExtra of userPontosExtras) {
      const originalPontoExtra = originalPontoExtraMap.get(pontoExtra.ponto_extra_id);

      // If ponto extra wasn't originally assigned or function changed
      if (!originalPontoExtra || originalPontoExtra.funcao_id !== pontoExtra.function_id) {
        return true;
      }
    }

    return false;
  };

  // Check if venda corporativa assignments have changed
  const checkVendaCorporativaAssignmentsChanged = () => {
    if (!userData?.vendasCorporativasColaboradores) return userVendasCorporativas.length > 0;

    // If number of vendas corporativas changed
    if (userData.vendasCorporativasColaboradores.length !== userVendasCorporativas.length) return true;

    // Create a map of original venda corporativa assignments
    const originalVendaCorporativaMap = new Map();
    userData.vendasCorporativasColaboradores.forEach(col => {
      originalVendaCorporativaMap.set(col.venda_corporativa_id, {
        funcao_id: col.funcao_id
      });
    });

    // Check if any venda corporativa assignment changed
    for (const vendaCorporativa of userVendasCorporativas) {
      const originalVendaCorporativa = originalVendaCorporativaMap.get(vendaCorporativa.venda_corporativa_id);

      // If venda corporativa wasn't originally assigned or function changed
      if (!originalVendaCorporativa || originalVendaCorporativa.funcao_id !== vendaCorporativa.function_id) {
        return true;
      }
    }

    return false;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setIsSubmitting(true);

      // Validate required fields
      if (!formData.username || !formData.email) {
        toast.error('Username and email are required', errorToastObject);
        setIsSubmitting(false);
        return;
      }

      // Validate password for new users
      if (isNewUser) {
        if (!newUserPassword) {
          toast.error('Password is required for new users', errorToastObject);
          setIsSubmitting(false);
          return;
        }

        if (newUserPassword !== confirmNewUserPassword) {
          toast.error('Passwords do not match', errorToastObject);
          setIsSubmitting(false);
          return;
        }

        if (newUserPassword.length < 6) {
          toast.error('Password must be at least 6 characters long', errorToastObject);
          setIsSubmitting(false);
          return;
        }
      }

      // Validate store assignments
      if (userStores.length === 0) {
        toast.error('User must be assigned to at least one store', errorToastObject);
        setIsSubmitting(false);
        return;
      }

      // Check if there are any changes for existing users
      if (!isNewUser) {
        const hasChanges = checkForChanges();
        const hasPasswordChanges = showPasswordFields &&
          passwordData.currentPassword &&
          passwordData.newPassword;
        const hasImageChanges = !!profileImage;

        // If no changes at all, inform the user and exit
        if (!hasChanges && !hasPasswordChanges && !hasImageChanges) {
          toast.info('No changes detected');
          setIsSubmitting(false);
          onClose();
          return;
        }

        // Handle password update for existing users
        if (showPasswordFields && passwordData.currentPassword && passwordData.newPassword) {
          if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error('New passwords do not match', errorToastObject);
            setIsSubmitting(false);
            return;
          }

          if (passwordData.newPassword.length < 6) {
            toast.error('Password must be at least 6 characters long', errorToastObject);
            setIsSubmitting(false);
            return;
          }

          try {
            setIsUpdatingPassword(true);
            await updatePassword({
              id: userId,
              ativo: formData.ativo,
              currentPassword: passwordData.currentPassword,
              newPassword: passwordData.newPassword
            });
            toast.success('Password updated successfully');
          } catch (error) {
            console.error('Error updating password:', error);
            toast.error(error.response?.data?.error || 'Failed to update password', errorToastObject);
            setIsSubmitting(false);
            setIsUpdatingPassword(false);
            return;
          } finally {
            setIsUpdatingPassword(false);
          }
        }
      }

      // Get default store ID
      const defaultStoreId = userStores.find(s => s.isDefault)?.store_id || userStores[0].store_id;

      // Prepare form data for submission
      const formDataToSubmit = new FormData();

      // Add basic user data
      formDataToSubmit.append('username', formData.username);
      formDataToSubmit.append('email', formData.email);
      formDataToSubmit.append('fullName', formData.fullName || '');
      formDataToSubmit.append('ativo', Boolean(formData.ativo));
      formDataToSubmit.append('loja_padrao_id', defaultStoreId);

      // Add ID for existing users
      if (!isNewUser) {
        formDataToSubmit.append('id', userId);
      }

      // Add password for new users
      if (isNewUser) {
        formDataToSubmit.append('password', newUserPassword);
      }

      // Add profile image if selected
      if (profileImage) {
        formDataToSubmit.append('profile_img', profileImage);
      }

      // Add store assignments
      const colaboradoresData = userStores.map(store => ({
        loja_id: store.store_id,
        funcao_id: store.function_id
      }));
      formDataToSubmit.append('colaboradores', JSON.stringify(colaboradoresData));

      // Add capacidades (permissions)
      if (formData.capacidades && formData.capacidades.length > 0) {
        const capacidadesIds = formData.capacidades.map(cap => cap.id || cap);
        formDataToSubmit.append('capacidades', JSON.stringify(capacidadesIds));
      }

      // Add ponto extra assignments
      if (userPontosExtras.length > 0) {
        const pontosExtrasData = userPontosExtras.map(pontoExtra => ({
          ponto_extra_id: pontoExtra.ponto_extra_id,
          funcao_id: pontoExtra.function_id
        }));
        formDataToSubmit.append('pontosExtrasFuncionarios', JSON.stringify(pontosExtrasData));
      }

      // Add venda corporativa assignments
      if (userVendasCorporativas.length > 0) {
        const vendasCorporativasData = userVendasCorporativas.map(vendaCorporativa => ({
          venda_corporativa_id: vendaCorporativa.venda_corporativa_id,
          funcao_id: vendaCorporativa.function_id
        }));
        formDataToSubmit.append('vendasCorporativasFuncionarios', JSON.stringify(vendasCorporativasData));
      }

      // Create or update user
      let result;
      if (isNewUser) {
        setIsCreating(true);
        result = await createColaborador(formDataToSubmit);
        toast.success('User created successfully');
      } else {
        setIsUpdating(true);
        result = await updateColaborador(formDataToSubmit);
        toast.success('User updated successfully');
      }

      // Call onSave callback with the result
      if (onSave) {
        onSave(result);
      }

      // Close modal
      onClose();
    } catch (error) {
      console.error('Error saving user:', error);
      toast.error(error.response?.data?.error || 'Failed to save user', errorToastObject);
    } finally {
      setIsSubmitting(false);
      setIsCreating(false);
      setIsUpdating(false);
    }
  };

  // Check if user has admin permissions
 /*  const canEditAdminFields = useMemo(() => {
    // Current user is an admin
    const isCurrentUserAdmin = capacidades.some(cap => cap.codigo === 'ADMIN');
    return isCurrentUserAdmin;
  }, [capacidades]); */

  // If modal is not open, don't render anything
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose}></div>

      {/* Modal */}
      <div className="flex items-center justify-center min-h-screen p-4">
        <div
          className="relative bg-base-100 rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto text-sm"
          onClick={(e) => e.stopPropagation()}
        >
          {isLoadingAll && <Loading />}

          <div className="p-4">
            {/* Header */}
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h3 className="font-bold text-lg">
                {isNewUser ? 'Create New User' : 'User Profile'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="btn btn-sm btn-circle btn-ghost"
              >
                <FaTimes className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              {/* Profile Image */}
              <div className="flex flex-col items-center mb-2">
                {/* Show admin badge if user has ADMIN capacity */}
                {formData?.capacidades?.some(cap => cap.codigo === 'ADMIN') && (
                  <span className="badge badge-sm badge-primary text-xs mb-1">
                    Administrador
                  </span>
                )}
                {/* Show function name for non-admin users */}
                {!formData?.capacidades?.some(cap => cap.codigo === 'ADMIN') && 
                 userData?.colaboradores && userData.colaboradores[0]?.funcao?.nome && (
                  <span className="badge badge-sm badge-ghost text-xs mb-1 bg-gray-100 text-gray-600">
                    {userData.colaboradores[0].funcao.nome}
                  </span>
                )}
                <div className="avatar">
                  <div className="w-16 h-16 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2 relative group">
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Profile"
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <ProfileImage
                        publicId={formData.profile_img}
                        size="w-16 h-16"
                      />
                    )}
                    {(imagePreview || formData.profile_img) && (
                      <div
                        className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer"
                        onClick={handleViewImage}
                      >
                        <FaEye className="text-white w-6 h-6" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="form-control mt-1 w-full">
                  <div className="flex gap-2 items-center justify-center">
                    {/* Hidden file input */}
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      className="hidden"
                    />

                    {/* Upload button */}
                    <button
                      type="button"
                      onClick={handleUploadClick}
                      className="btn btn-outline btn-xs"
                      disabled={isLoadingAll}
                    >
                      <FaFileUpload className="mr-1 text-xs" /> Choose File
                    </button>

                    {/* View button - only show if there's an image */}
                    {(imagePreview || formData.profile_img) && (
                      <button
                        type="button"
                        onClick={handleViewImage}
                        className="btn btn-outline btn-info btn-xs"
                        disabled={isLoadingAll}
                      >
                        <FaEye className="mr-1 text-xs" /> View
                      </button>
                    )}

                    {/* Remove button - only show if there's an image */}
                    {(imagePreview || formData.profile_img) && (
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="btn btn-outline btn-error btn-xs"
                        disabled={isLoadingAll}
                      >
                        <FaTrash className="text-xs" />
                      </button>
                    )}
                  </div>

                  {/* Show selected file name */}
                  {profileImage && (
                    <div className="mt-1 text-xs text-center">
                      Selected: {profileImage.name.length > 20
                        ? profileImage.name.substring(0, 20) + '...'
                        : profileImage.name}
                    </div>
                  )}
                </div>
              </div>

              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Username <span className="text-error">*</span></span>
                  </label>
                  <input
                    type="text"
                    name="username"
                    className="input input-bordered input-sm w-full"
                    value={formData.username}
                    onChange={handleChange}
                    disabled={isLoadingAll}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Email <span className="text-error">*</span></span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    className="input input-bordered input-sm w-full"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={isLoadingAll}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Full Name</span>
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    className="input input-bordered input-sm w-full"
                    value={formData.fullName}
                    onChange={handleChange}
                    disabled={isLoadingAll}
                  />
                </div>

                {!isNewUser && (
                  <div className="form-control">
                    <label className="label py-0">
                      <span className="label-text text-xs">Status</span>
                    </label>
                    <label className="label cursor-pointer justify-start gap-2">
                      <input
                        type="checkbox"
                        name="ativo"
                        className="toggle toggle-primary toggle-sm"
                        checked={formData.ativo}
                        onChange={handleChange}
                        disabled={isLoadingAll}
                      />
                      <span className="label-text">Active</span>
                    </label>
                  </div>
                )}
              </div>

              {/* Password fields for new users */}
              {isNewUser && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div className="form-control">
                    <label className="label py-0">
                      <span className="label-text text-xs">Password <span className="text-error">*</span></span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.newUser ? "text" : "password"}
                        className="input input-bordered input-sm w-full pr-10"
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        disabled={isLoadingAll}
                        required
                      />
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                        onClick={() => togglePasswordVisibility('newUser')}
                      >
                        {showPassword.newUser ? <FaEyeSlash className="text-gray-400" /> : <FaEye className="text-gray-400" />}
                      </button>
                    </div>
                  </div>

                  <div className="form-control">
                    <label className="label py-0">
                      <span className="label-text text-xs">Confirm Password <span className="text-error">*</span></span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.confirmNewUser ? "text" : "password"}
                        className="input input-bordered input-sm w-full pr-10"
                        value={confirmNewUserPassword}
                        onChange={(e) => setConfirmNewUserPassword(e.target.value)}
                        disabled={isLoadingAll}
                        required
                      />
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                        onClick={() => togglePasswordVisibility('confirmNewUser')}
                      >
                        {showPassword.confirmNewUser ? <FaEyeSlash className="text-gray-400" /> : <FaEye className="text-gray-400" />}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Password change option for existing users */}
              {!isNewUser && (
                <div className="form-control">
                  <label className="cursor-pointer label justify-start gap-2 py-0">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-primary checkbox-xs"
                      checked={showPasswordFields}
                      onChange={() => setShowPasswordFields(!showPasswordFields)}
                      disabled={isLoadingAll}
                    />
                    <span className="label-text text-xs">Change Password</span>
                  </label>

                  {showPasswordFields && (
                    <div className="grid grid-cols-1 gap-2 mt-1">
                      <div className="form-control">
                        <label className="label py-0">
                          <span className="label-text text-xs">Current Password <span className="text-error">*</span></span>
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword.current ? "text" : "password"}
                            name="currentPassword"
                            className="input input-bordered input-sm w-full pr-10"
                            value={passwordData.currentPassword}
                            onChange={handlePasswordChange}
                            disabled={isLoadingAll}
                            required={showPasswordFields}
                          />
                          <button
                            type="button"
                            className="absolute inset-y-0 right-0 pr-3 flex items-center"
                            onClick={() => togglePasswordVisibility('current')}
                          >
                            {showPassword.current ? <FaEyeSlash className="text-gray-400" /> : <FaEye className="text-gray-400" />}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div className="form-control">
                          <label className="label py-0">
                            <span className="label-text text-xs">New Password <span className="text-error">*</span></span>
                          </label>
                          <div className="relative">
                            <input
                              type={showPassword.new ? "text" : "password"}
                              name="newPassword"
                              className="input input-bordered input-sm w-full pr-10"
                              value={passwordData.newPassword}
                              onChange={handlePasswordChange}
                              disabled={isLoadingAll}
                              required={showPasswordFields}
                            />
                            <button
                              type="button"
                              className="absolute inset-y-0 right-0 pr-3 flex items-center"
                              onClick={() => togglePasswordVisibility('new')}
                            >
                              {showPassword.new ? <FaEyeSlash className="text-gray-400" /> : <FaEye className="text-gray-400" />}
                            </button>
                          </div>
                        </div>

                        <div className="form-control">
                          <label className="label py-0">
                            <span className="label-text text-xs">Confirm New Password <span className="text-error">*</span></span>
                          </label>
                          <div className="relative">
                            <input
                              type={showPassword.confirm ? "text" : "password"}
                              name="confirmPassword"
                              className="input input-bordered input-sm w-full pr-10"
                              value={passwordData.confirmPassword}
                              onChange={handlePasswordChange}
                              disabled={isLoadingAll}
                              required={showPasswordFields}
                            />
                            <button
                              type="button"
                              className="absolute inset-y-0 right-0 pr-3 flex items-center"
                              onClick={() => togglePasswordVisibility('confirm')}
                            >
                              {showPassword.confirm ? <FaEyeSlash className="text-gray-400" /> : <FaEye className="text-gray-400" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tabs for different assignments */}
              <div className="tabs tabs-boxed">
                <a
                  className={`tab ${activeTab === 'stores' ? 'tab-active' : ''}`}
                  onClick={() => setActiveTab('stores')}
                >
                  Stores
                </a>
                <a
                  className={`tab ${activeTab === 'pontosExtras' ? 'tab-active' : ''}`}
                  onClick={() => setActiveTab('pontosExtras')}
                >
                  Pontos Extras
                </a>
                <a
                  className={`tab ${activeTab === 'vendasCorporativas' ? 'tab-active' : ''}`}
                  onClick={() => setActiveTab('vendasCorporativas')}
                >
                  Vendas Corp.
                </a>
              </div>

              {/* Store Assignments Tab */}
              {activeTab === 'stores' && (
                <div className="form-control mt-2">
                  <h3 className="text-sm font-semibold mb-1">Store Assignments <span className="text-error">*</span></h3>

                  {/* Current store assignments */}
                  {userStores.length > 0 && (
                    <div className="overflow-x-auto mb-2">
                      <table className="table table-xs w-full">
                        <thead>
                          <tr>
                            <th>Store</th>
                            <th>Function</th>
                            <th>Default</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {userStores.map((item) => (
                            <tr key={item.store_id}>
                              <td>{item.storeName} ({item.storeCode})</td>
                              <td>{item.functionName} ({item.functionCode})</td>
                              <td>
                                <input
                                  type="radio"
                                  name="defaultStore"
                                  className="radio radio-primary radio-xs"
                                  checked={item.isDefault}
                                  onChange={() => handleSetDefaultStore(item.store_id)}
                                  disabled={isLoadingAll || userStores.length === 1}
                                />
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-error btn-xs btn-square"
                                  onClick={() => handleRemoveStore(item.store_id)}
                                  disabled={isLoadingAll || userStores.length === 1} // Can't remove the last store
                                >
                                  <FaTrash className="w-3 h-3" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Add new store assignment */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 p-2 bg-base-200 rounded-lg">
                    <div className="form-control">
                      <label className="label py-0">
                        <span className="label-text text-xs">Store</span>
                      </label>
                      <select
                        className="select select-bordered select-sm w-full"
                        value={selectedStore}
                        onChange={(e) => setSelectedStore(e.target.value)}
                        disabled={isLoadingAll}
                      >
                        <option value="">Select Store</option>
                        {lojas.map(store => (
                          <option
                            key={store.id}
                            value={store.id}
                            disabled={userStores.some(item => item.store_id === store.id)}
                          >
                            {store.nome} - {store.codigo}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-control">
                      <label className="label py-0">
                        <span className="label-text text-xs">Function</span>
                      </label>
                      <select
                        className="select select-bordered select-sm w-full"
                        value={selectedFunction}
                        onChange={(e) => setSelectedFunction(e.target.value)}
                        disabled={isLoadingAll || !selectedStore}
                      >
                        <option value="">Select Function</option>
                        {funcoes.map(func => (
                          <option key={func.id} value={func.id}>
                            {func.nome} - {func.codigo}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-control justify-end">
                      <label className="label py-0 opacity-0">
                        <span className="label-text text-xs">Add</span>
                      </label>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={handleAddStore}
                        disabled={!selectedStore || !selectedFunction || isLoadingAll}
                      >
                        <FaPlus className="mr-1" /> Add
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Ponto Extra Assignments Tab */}
              {activeTab === 'pontosExtras' && (
                <div className="form-control mt-2">
                  <h3 className="text-sm font-semibold mb-1">Ponto Extra Assignments</h3>

                  {/* Current ponto extra assignments */}
                  {userPontosExtras.length > 0 && (
                    <div className="overflow-x-auto mb-2">
                      <table className="table table-xs w-full">
                        <thead>
                          <tr>
                            <th>Ponto Extra</th>
                            <th>Function</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {userPontosExtras.map((item) => (
                            <tr key={item.ponto_extra_id}>
                              <td>{item.pontoExtraName}</td>
                              <td>{item.functionName} ({item.functionCode})</td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-error btn-xs btn-square"
                                  onClick={() => handleRemovePontoExtra(item.ponto_extra_id)}
                                  disabled={isLoadingAll}
                                >
                                  <FaTrash className="w-3 h-3" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Add new ponto extra assignment */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 p-2 bg-base-200 rounded-lg">
                    <div className="form-control">
                      <label className="label py-0">
                        <span className="label-text text-xs">Ponto Extra</span>
                      </label>
                      <select
                        className="select select-bordered select-sm w-full"
                        value={selectedPontoExtra}
                        onChange={(e) => setSelectedPontoExtra(e.target.value)}
                        disabled={isLoadingAll}
                      >
                        <option value="">Select Ponto Extra</option>
                        {pontosExtras.map(pontoExtra => (
                          <option
                            key={pontoExtra.id}
                            value={pontoExtra.id}
                            disabled={userPontosExtras.some(item => item.ponto_extra_id === pontoExtra.id)}
                          >
                            {pontoExtra.nome}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-control">
                      <label className="label py-0">
                        <span className="label-text text-xs">Function</span>
                      </label>
                      <select
                        className="select select-bordered select-sm w-full"
                        value={selectedFunction}
                        onChange={(e) => setSelectedFunction(e.target.value)}
                        disabled={isLoadingAll || !selectedPontoExtra}
                      >
                        <option value="">Select Function</option>
                        {funcoes.map(func => (
                          <option key={func.id} value={func.id}>
                            {func.nome} - {func.codigo}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-control justify-end">
                      <label className="label py-0 opacity-0">
                        <span className="label-text text-xs">Add</span>
                      </label>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={handleAddPontoExtra}
                        disabled={!selectedPontoExtra || !selectedFunction || isLoadingAll}
                      >
                        <FaPlus className="mr-1" /> Add
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Venda Corporativa Assignments Tab */}
              {activeTab === 'vendasCorporativas' && (
                <div className="form-control mt-2">
                  <h3 className="text-sm font-semibold mb-1">Venda Corporativa Assignments</h3>

                  {/* Current venda corporativa assignments */}
                  {userVendasCorporativas.length > 0 && (
                    <div className="overflow-x-auto mb-2">
                      <table className="table table-xs w-full">
                        <thead>
                          <tr>
                            <th>Venda Corporativa</th>
                            <th>Function</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {userVendasCorporativas.map((item) => (
                            <tr key={item.venda_corporativa_id}>
                              <td>{item.vendaCorporativaName}</td>
                              <td>{item.functionName} ({item.functionCode})</td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-error btn-xs btn-square"
                                  onClick={() => handleRemoveVendaCorporativa(item.venda_corporativa_id)}
                                  disabled={isLoadingAll}
                                >
                                  <FaTrash className="w-3 h-3" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Add new venda corporativa assignment */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 p-2 bg-base-200 rounded-lg">
                    <div className="form-control">
                      <label className="label py-0">
                        <span className="label-text text-xs">Venda Corporativa</span>
                      </label>
                      <select
                        className="select select-bordered select-sm w-full"
                        value={selectedVendaCorporativa}
                        onChange={(e) => setSelectedVendaCorporativa(e.target.value)}
                        disabled={isLoadingAll}
                      >
                        <option value="">Select Venda Corporativa</option>
                        {vendasCorporativas.map(vendaCorporativa => (
                          <option
                            key={vendaCorporativa.id}
                            value={vendaCorporativa.id}
                            disabled={userVendasCorporativas.some(item => item.venda_corporativa_id === vendaCorporativa.id)}
                          >
                            {vendaCorporativa.nome}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-control">
                      <label className="label py-0">
                        <span className="label-text text-xs">Function</span>
                      </label>
                      <select
                        className="select select-bordered select-sm w-full"
                        value={selectedFunction}
                        onChange={(e) => setSelectedFunction(e.target.value)}
                        disabled={isLoadingAll || !selectedVendaCorporativa}
                      >
                        <option value="">Select Function</option>
                        {funcoes.map(func => (
                          <option key={func.id} value={func.id}>
                            {func.nome} - {func.codigo}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-control justify-end">
                      <label className="label py-0 opacity-0">
                        <span className="label-text text-xs">Add</span>
                      </label>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={handleAddVendaCorporativa}
                        disabled={!selectedVendaCorporativa || !selectedFunction || isLoadingAll}
                      >
                        <FaPlus className="mr-1" /> Add
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Form Actions */}
              <div className="pt-2 border-t mt-2 flex justify-end gap-2">
                {isNewUser ? (
                  <>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={isLoadingAll}
                    >
                      {isSubmitting ? (
                        <span className="loading loading-spinner loading-xs"></span>
                      ) : (
                        <>
                          <FaCheck className="mr-1" /> Create User
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={onClose}
                      disabled={isLoadingAll}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setIsAuthModalOpen(true);
                      }}
                      disabled={!canManageAuthorizations || isLoadingAll}
                    >
                      <FaKey className="mr-1" />
                      Manage Authorizations
                    </button>

                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={isLoadingAll}
                    >
                      {isSubmitting ? (
                        <span className="loading loading-spinner loading-xs"></span>
                      ) : (
                        <>
                          <FaCheck className="mr-1" /> Save Changes
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={onClose}
                      disabled={isLoadingAll}
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Authorization Modal */}
      {isAuthModalOpen && (
        <AuthorizationModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          userId={userId}
          userData={{
            username: formData.username,
            email: formData.email,
            fullName: formData.fullName,
            profile_img: formData.profile_img || imagePreview
          }}
          userCapacidades={formData.capacidades || []}
          isCurrentUserAdmin={isAdmin}
          onSave={() => {
            refetchUser();
            setIsAuthModalOpen(false);
          }}
        />
      )}

      {/* Image Preview Modal */}
      {isImagePreviewModalOpen && (
        <ComprovanteModal
          isOpen={isImagePreviewModalOpen}
          onClose={() => setIsImagePreviewModalOpen(false)}
          imageUrl={imagePreview || profileImageUrl}
          isLoading={false}
          title="Profile Image"
        />
      )}
    </div>
  );
}


