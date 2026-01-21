import { useState, useEffect } from "react";
import { useApp } from "../lib/AppContext";
import { AdminDashboardOverview } from "./admin/AdminDashboardOverview";
import { AdminUsersManagement } from "./admin/AdminUsersManagement";
import { AdminBlocksManagement } from "./admin/AdminBlocksManagement";
import { AdminLogsViewer } from "./admin/AdminLogsViewer";
import { AdminSettings } from "./admin/AdminSettings";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { toast } from "sonner";
import { firebaseDeviceAPI, MaintenanceReport } from "../lib/firebaseDeviceAPI";
import { 
  LayoutDashboard, 
  Users, 
  Building2, 
  FileText, 
  Settings,
  X,
  Eye,
  EyeOff,
  Phone,
  Briefcase,
  Lock,
  Zap
} from "lucide-react";
import { 
  createUserAccount, 
  getAllUsers, 
  updateUserAccount, 
  updateUserPassword,
  deleteUserAccount,
  UserAccount,
  createUserAccountWithUserId,
  getUserByUserId,
  getAllBlocks,
  createBlock,
  updateBlock,
  deleteBlock,
  initializeDefaultBlocks,
  HostelBlock,
  auth,
  db
} from "../lib/firebase";
import { getAuth, updatePassword, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";

// Types
type TabType = 'dashboard' | 'users' | 'blocks' | 'logs' | 'settings';

interface ActivityLog {
  id: string;
  timestamp: string;
  action: string;
  performedBy: string;
  status: 'success' | 'warning' | 'error';
}

interface MaintenanceLog {
  id: string;
  timestamp: string;
  action: string;
  performedBy: string;
  status: 'completed' | 'pending' | 'in-progress';
  room?: string;
  block?: string;
  issueType?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  description?: string;
  reportType?: 'warden' | 'system' | 'technician';
}

interface AdminDashboardProps {
  onBack?: () => void;
  onLogout?: () => void;
}

export function AdminDashboard({ onBack, onLogout }: AdminDashboardProps) {
  const { t, isDarkMode, userEmail } = useApp();
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Add User Modal State
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formAssignedRooms, setFormAssignedRooms] = useState<string[]>([]);

  // Edit User Modal State
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [editFormName, setEditFormName] = useState('');
  const [editFormEmail, setEditFormEmail] = useState('');
  const [editFormRole, setEditFormRole] = useState('');
  const [editFormPhoneNumber, setEditFormPhoneNumber] = useState('');
  const [editFormPosition, setEditFormPosition] = useState('');
  const [editFormPassword, setEditFormPassword] = useState('');
  const [editFormConfirmPassword, setEditFormConfirmPassword] = useState('');
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [showEditConfirmPassword, setShowEditConfirmPassword] = useState(false);

  // Edit Block Modal State
  const [showEditBlockModal, setShowEditBlockModal] = useState(false);
  const [editingBlock, setEditingBlock] = useState<HostelBlock | null>(null);
  const [blockFormName, setBlockFormName] = useState('');
  const [blockFormRooms, setBlockFormRooms] = useState('');
  const [blockFormWarden, setBlockFormWarden] = useState('');

  // Add Block Modal State
  const [showAddBlockModal, setShowAddBlockModal] = useState(false);
  const [addBlockName, setAddBlockName] = useState('');
  const [addBlockRooms, setAddBlockRooms] = useState('');
  const [addBlockWarden, setAddBlockWarden] = useState('');

  // Assign Warden Modal State
  const [showAssignWardenModal, setShowAssignWardenModal] = useState(false);
  const [assigningBlockId, setAssigningBlockId] = useState<string | null>(null);
  const [selectedWarden, setSelectedWarden] = useState('');

  // Firebase Data State
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [blocks, setBlocks] = useState<HostelBlock[]>([]);
  const [maintenanceReports, setMaintenanceReports] = useState<MaintenanceReport[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingBlocks, setIsLoadingBlocks] = useState(true);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [isLoadingDevices, setIsLoadingDevices] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  // Load users and blocks from Firebase on component mount
  useEffect(() => {
    const loadData = async () => {
      // Load users
      try {
        setIsLoadingUsers(true);
        setUsersError(null);
        console.log('🔄 Loading users from Firebase...');
        const users = await getAllUsers();
        console.log('✅ Loaded users:', users);
        
        // Validate user data structure
        const validUsers = users.filter(user => 
          user && 
          typeof user.id === 'string' && 
          user.id.length > 0
        );
        
        console.log('📊 Valid users count:', validUsers.length, 'Total users:', users.length);
        setAccounts(validUsers);
      } catch (error) {
        console.error('❌ Error loading users:', error);
        setUsersError('Failed to load users. Please check your connection and try again.');
        // Show empty state on error - no fallback demo data
        setAccounts([]);
      } finally {
        setIsLoadingUsers(false);
      }
      
      // Load blocks
      try {
        setIsLoadingBlocks(true);
        console.log('🏢 Loading blocks from Firebase...');
        
        // Initialize default blocks if needed
        await initializeDefaultBlocks();
        
        const blocks = await getAllBlocks();
        console.log('✅ Loaded blocks:', blocks);
        setBlocks(blocks);
      } catch (error) {
        console.error('❌ Error loading blocks:', error);
        // Show empty state on error - no fallback demo data
        setBlocks([]);
      } finally {
        setIsLoadingBlocks(false);
      }

      // Load maintenance reports
      try {
        setIsLoadingReports(true);
        console.log('🔧 Loading maintenance reports from Firebase...');
        const reports = await firebaseDeviceAPI.getMaintenanceReports();
        console.log('✅ Loaded maintenance reports:', reports);
        setMaintenanceReports(reports);
      } catch (error) {
        console.error('❌ Error loading maintenance reports:', error);
        setMaintenanceReports([]);
      } finally {
        setIsLoadingReports(false);
      }

      // Load devices from Firebase
      try {
        setIsLoadingDevices(true);
        console.log('🔌 Loading devices from Firebase...');
        const allDevices = await firebaseDeviceAPI.getDevices();
        console.log('✅ Loaded devices:', allDevices);
        setDevices(allDevices);
      } catch (error) {
        console.error('❌ Error loading devices:', error);
        setDevices([]);
      } finally {
        setIsLoadingDevices(false);
      }
    };

    loadData();
  }, []);


  // Empty logs - ready for real activity tracking integration
  const activityLogs: ActivityLog[] = [];

  // Convert Firebase maintenance reports to MaintenanceLog format
  const maintenanceLogs: MaintenanceLog[] = maintenanceReports.map(report => ({
    id: report.id,
    timestamp: report.reportedAt.toDate().toISOString(),
    action: `${report.issueType.replace(/_/g, ' ')} - ${report.description.substring(0, 50)}${report.description.length > 50 ? '...' : ''}`,
    performedBy: report.reportedBy,
    status: report.status,
    room: report.roomNumber,
    issueType: report.issueType,
    priority: report.priority,
    description: report.description,
    reportType: 'warden'
  }));

  // Calculate real stats from loaded data
  const stats = {
    // Count active wardens from user management - normalize role comparison
    totalWardens: accounts.filter(a => 
      a.role && a.role.toLowerCase() === 'warden' && 
      a.status === 'active'
    ).length,
    
    // Count active HR from user management - normalize role comparison
    totalHR: accounts.filter(a => 
      a.role && a.role.toLowerCase() === 'hr' && 
      a.status === 'active'
    ).length,
    
    // Count total alerts from maintenance reports
    totalAlerts: maintenanceReports.filter(r => r.priority === 'high').length,
    
    // Count active devices (online devices from Firebase)
    activeDevices: devices.filter(d => d.online).length,
    
    // Count active blocks from block management
    totalHostels: blocks.filter(block => block.status === 'active').length,
    
    // Count offline devices
    offlineDevices: devices.filter(d => !d.online).length,
  };

  // Debug log to verify stats calculation
  console.log('📊 Admin Dashboard Stats:', {
    totalUsers: accounts.length,
    totalWardens: stats.totalWardens,
    totalHR: stats.totalHR,
    totalBlocks: blocks.length,
    activeBlocks: stats.totalHostels,
    totalDevices: devices.length,
    activeDevices: stats.activeDevices,
    offlineDevices: stats.offlineDevices,
    totalAlerts: stats.totalAlerts,
    userRoles: accounts.map(a => ({email: a.email, role: a.role, status: a.status}))
  });

  // Generate monthly alerts data from maintenance reports
  const monthlyAlertsData: { month: string; alerts: number }[] = (() => {
    // Get last 6 months
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const monthsData: { month: string; alerts: number }[] = [];
    
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = monthNames[date.getMonth()];
      const year = date.getFullYear();
      const monthKey = `${monthName} ${year}`;
      
      // Count maintenance reports for this month
      const alertCount = maintenanceReports.filter(report => {
        const reportDate = report.reportedAt.toDate();
        return reportDate.getMonth() === date.getMonth() && 
               reportDate.getFullYear() === date.getFullYear();
      }).length;
      
      monthsData.push({
        month: monthName,
        alerts: alertCount
      });
    }
    
    return monthsData;
  })();

  // Event handlers
  const handleEditUser = (account: UserAccount) => {
    setEditingUser(account);
    setEditFormName(account.name || '');
    setEditFormEmail(account.email || '');
    setEditFormRole(account.role || '');
    setEditFormPhoneNumber(account.phoneNumber || '');
    setEditFormPosition(account.position || account.role || '');
    setShowEditUserModal(true);
  };

  const handleToggleUserStatus = async (id: string) => {
    try {
      const user = accounts.find(acc => acc.id === id);
      if (!user) return;

      const newStatus = user.status === 'active' ? 'disabled' : 'active';
      
      // Update in Firebase
      await updateUserAccount(id, { status: newStatus });
      
      // Update local state
      setAccounts(prev => prev.map(account => 
        account.id === id 
          ? { ...account, status: newStatus }
          : account
      ));
      
      console.log('User status updated successfully');
    } catch (error) {
      console.error('Error updating user status:', error);
      alert('Error updating user status. Please try again.');
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      // Delete from Firebase
      await deleteUserAccount(id);
      
      // Update local state
      setAccounts(prev => prev.filter(account => account.id !== id));
      
      console.log('User deleted successfully');
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('Error deleting user. Please try again.');
    }
  };

  const handleAddUser = () => {
    // Open the add user modal
    setShowAddUserModal(true);
  };

  const resetUserForm = () => {
    setFormName('');
    setFormEmail('');
    setFormRole('');
    setFormPassword('');
    setFormAssignedRooms([]);
  };

  const handleSaveUser = async () => {
    // Validation
    if (!formName.trim()) {
      return;
    }
    
    if (!formEmail.trim()) {
      return;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formEmail.trim())) {
      return;
    }
    
    // Check if email already exists
    if (accounts.some(acc => acc.email.toLowerCase() === formEmail.trim().toLowerCase())) {
      return;
    }
    
    if (!formRole) {
      return;
    }

    if (!formPassword.trim() || formPassword.trim().length < 6) {
      return;
    }

    try {
      setIsCreatingUser(true);
      
      // Create user with Firebase
      const newUser = await createUserAccount({
        name: formName.trim(),
        email: formEmail.trim().toLowerCase(),
        password: formPassword.trim(),
        role: formRole,
        assignedRooms: formAssignedRooms
      });

      // Add to local accounts list immediately
      setAccounts(prev => {
        console.log('✅ Adding new user to accounts list:', newUser.name);
        console.log('📊 Previous accounts count:', prev.length);
        const updated = [...prev, newUser];
        console.log('📊 Updated accounts count:', updated.length);
        return updated;
      });
      
      // Reset form and close modal
      resetUserForm();
      setShowAddUserModal(false);
      
      console.log('User created successfully:', newUser.email);
      
      // Show success toast
      toast.success('User created successfully!', {
        description: `${newUser.name} has been added to the user management list.`,
        duration: 4000
      });
      
      // Refresh the user list from Firebase to ensure consistency
      try {
        const allUsers = await getAllUsers();
        console.log('🔄 Refreshed user list from Firebase, count:', allUsers.length);
        setAccounts(allUsers);
      } catch (refreshError) {
        console.warn('⚠️ Could not refresh user list, keeping local state');
      }
      
    } catch (error) {
      console.error('Error creating user:', error);
      toast.error('Error creating user', {
        description: 'Please try again. If the problem persists, check your connection.',
        duration: 4000
      });
    } finally {
      setIsCreatingUser(false);
    }
  };

  // Edit User Functions
  const resetEditUserForm = () => {
    setEditingUser(null);
    setEditFormName('');
    setEditFormEmail('');
    setEditFormRole('');
    setEditFormPhoneNumber('');
    setEditFormPosition('');
    setEditFormPassword('');
    setEditFormConfirmPassword('');
    setShowPasswordFields(false);
    setShowEditPassword(false);
    setShowEditConfirmPassword(false);
  };

  const handleSaveEditUser = async () => {
    if (!editingUser) return;

    // Validation
    if (!editFormName.trim()) {
      toast.error('Name is required');
      return;
    }
    
    if (!editFormEmail.trim()) {
      toast.error('Email is required');
      return;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(editFormEmail.trim())) {
      toast.error('Please enter a valid email address');
      return;
    }
    
    // Check if email already exists (excluding current user)
    if (accounts.some(acc => acc.id !== editingUser.id && acc.email.toLowerCase() === editFormEmail.trim().toLowerCase())) {
      toast.error('Email already exists');
      return;
    }
    
    if (!editFormRole) {
      toast.error('Role is required');
      return;
    }

    // Password validation if password change is requested
    if (showPasswordFields) {
      if (!editFormPassword.trim()) {
        toast.error('New password is required');
        return;
      }

      if (editFormPassword.length < 6) {
        toast.error('Password must be at least 6 characters long');
        return;
      }

      if (editFormPassword !== editFormConfirmPassword) {
        toast.error('Passwords do not match');
        return;
      }
    }

    try {
      // Update user with Firebase
      await updateUserAccount(editingUser.id, {
        name: editFormName.trim(),
        email: editFormEmail.trim().toLowerCase(),
        role: editFormRole,
        phoneNumber: editFormPhoneNumber.trim(),
        position: editFormPosition.trim()
      });

      // Update password if requested
      if (showPasswordFields && editFormPassword.trim()) {
        await updateUserPassword(editingUser.id, editFormPassword);
        console.log('✅ User password update requested');
      }

      // Update local accounts list
      setAccounts(prev => prev.map(account => 
        account.id === editingUser.id 
          ? { ...account, name: editFormName.trim(), email: editFormEmail.trim().toLowerCase(), role: editFormRole, phoneNumber: editFormPhoneNumber.trim(), position: editFormPosition.trim() }
          : account
      ));
      
      // Reset form and close modal
      resetEditUserForm();
      setShowEditUserModal(false);
      
      let successMessage = 'User updated successfully!';
      if (showPasswordFields) {
        successMessage += ' Password reset has been requested - user will need to set a new password on next login.';
      }
      toast.success(successMessage);
      console.log('User updated successfully:', editFormEmail);
      
    } catch (error) {
      console.error('Error updating user:', error);
      toast.error('Error updating user. Please try again.');
    }
  };

  // Block management handlers
  const handleEditBlock = (block: HostelBlock) => {
    setEditingBlock(block);
    setBlockFormName(block.name);
    setBlockFormRooms(block.rooms.toString());
    setBlockFormWarden(block.warden);
    setShowEditBlockModal(true);
  };

  const resetBlockForm = () => {
    setEditingBlock(null);
    setBlockFormName('');
    setBlockFormRooms('');
    setBlockFormWarden('');
  };

  const handleSaveBlock = async () => {
    if (!editingBlock) return;

    try {
      // Validation
      if (!blockFormName.trim()) {
        alert('Block name is required');
        return;
      }
      
      if (!blockFormRooms.trim() || isNaN(parseInt(blockFormRooms))) {
        alert('Valid room count is required');
        return;
      }

      // Update block in Firebase
      await updateBlock(editingBlock.id, {
        name: blockFormName.trim(),
        rooms: parseInt(blockFormRooms),
        warden: blockFormWarden || 'Unassigned'
      });

      // Update local state
      setBlocks(prev => prev.map(block => 
        block.id === editingBlock.id 
          ? { 
              ...block, 
              name: blockFormName.trim(),
              rooms: parseInt(blockFormRooms),
              warden: blockFormWarden || 'Unassigned',
              updatedAt: new Date()
            }
          : block
      ));

      // Reset form and close modal
      resetBlockForm();
      setShowEditBlockModal(false);
      
      console.log('✅ Block updated successfully');
    } catch (error) {
      console.error('❌ Error updating block:', error);
      alert('Error updating block. Please try again.');
    }
  };

  const handleDeleteBlock = async (id: string) => {
    try {
      await deleteBlock(id);
      setBlocks(prev => prev.filter(block => block.id !== id));
      console.log('✅ Block deleted successfully');
    } catch (error) {
      console.error('❌ Error deleting block:', error);
      alert('Error deleting block. Please try again.');
    }
  };

  const handleAddBlock = () => {
    setShowAddBlockModal(true);
  };

  const resetAddBlockForm = () => {
    setAddBlockName('');
    setAddBlockRooms('');
    setAddBlockWarden('');
  };

  const handleSaveNewBlock = async () => {
    try {
      // Validation
      if (!addBlockName.trim()) {
        alert('Block name is required');
        return;
      }
      
      if (!addBlockRooms.trim() || isNaN(parseInt(addBlockRooms))) {
        alert('Valid room count is required');
        return;
      }

      // Create new block in Firebase
      const newBlock = await createBlock({
        name: addBlockName.trim(),
        rooms: parseInt(addBlockRooms),
        warden: addBlockWarden || 'Unassigned',
        status: 'active'
      });

      // Add to local state
      setBlocks(prev => [...prev, newBlock]);

      // Reset form and close modal
      resetAddBlockForm();
      setShowAddBlockModal(false);
      
      console.log('✅ Block created successfully:', newBlock);
    } catch (error) {
      console.error('❌ Error creating block:', error);
      alert('Error creating block. Please try again.');
    }
  };

  const handleAssignWarden = (blockId: string) => {
    const block = blocks.find(b => b.id === blockId);
    if (block) {
      setAssigningBlockId(blockId);
      setSelectedWarden(block.warden === 'Unassigned' ? '' : block.warden);
      setShowAssignWardenModal(true);
    }
  };

  const resetAssignWardenForm = () => {
    setAssigningBlockId(null);
    setSelectedWarden('');
  };

  const handleSaveWardenAssignment = () => {
    if (!assigningBlockId) return;

    // Update block with new warden
    setBlocks(prev => prev.map(block => 
      block.id === assigningBlockId 
        ? { ...block, warden: selectedWarden || 'Unassigned' }
        : block
    ));

    // Reset form and close modal
    resetAssignWardenForm();
    setShowAssignWardenModal(false);
  };

  // Settings handlers
  const handleEditProfile = () => {
    // TODO: Implement edit profile functionality
  };

  const handleChangePassword = () => {
    // TODO: Implement change password functionality
  };

  // Maintenance report status update handler
  const handleMaintenanceStatusUpdate = async (logId: string, status: 'pending' | 'in-progress' | 'completed') => {
    try {
      await firebaseDeviceAPI.updateMaintenanceReportStatus(logId, status, userEmail || 'admin');
      
      // Update local state
      setMaintenanceReports(prev =>
        prev.map(report =>
          report.id === logId ? { ...report, status } : report
        )
      );
      
      toast.success(`Maintenance report marked as ${status}`);
      console.log('✅ Maintenance report status updated:', logId, status);
    } catch (error) {
      console.error('❌ Error updating maintenance report:', error);
      toast.error('Failed to update report status');
    }
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-[#1A1A1A]' : 'bg-[#FAFAFA]'}`}>
      {/* Content based on active tab */}
      {activeTab === 'dashboard' && (
        <AdminDashboardOverview
          stats={stats}
          monthlyAlertsData={monthlyAlertsData}
          activityLogs={activityLogs}
          userEmail={userEmail}
        />
      )}

      {activeTab === 'users' && (
        <>
          {isLoadingUsers ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex flex-col items-center space-y-4">
                <div className="w-8 h-8 border-4 border-[#08796B]/20 border-t-[#08796B] rounded-full animate-spin"></div>
                <p className="text-gray-600 dark:text-gray-400">Loading users...</p>
              </div>
            </div>
          ) : usersError ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                  <X className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
                <p className="text-red-600 dark:text-red-400">{usersError}</p>
                <button 
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-[#08796B] text-white rounded-lg hover:bg-[#065D52] transition-colors"
                >
                  Reload Page
                </button>
              </div>
            </div>
          ) : (
            <AdminUsersManagement
              accounts={accounts}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onEditUser={handleEditUser}
              onToggleUserStatus={handleToggleUserStatus}
              onDeleteUser={handleDeleteUser}
              onAddUser={handleAddUser}
            />
          )}
        </>
      )}

      {activeTab === 'blocks' && (
        <AdminBlocksManagement
          blocks={blocks}
          onEditBlock={handleEditBlock}
          onDeleteBlock={handleDeleteBlock}
          onAddBlock={handleAddBlock}
          onAssignWarden={handleAssignWarden}
        />
      )}



      {activeTab === 'logs' && (
        <AdminLogsViewer
          activityLogs={activityLogs}
          maintenanceLogs={maintenanceLogs}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          dateFilter={dateFilter}
          setDateFilter={setDateFilter}
          onMaintenanceStatusUpdate={handleMaintenanceStatusUpdate}
        />
      )}

      {activeTab === 'settings' && (
        <AdminSettings
          onEditProfile={handleEditProfile}
          onChangePassword={handleChangePassword}
          onLogout={onLogout || (() => {})}
        />
      )}

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-[#2A2A2A] border-t border-[#E0E0E0] dark:border-gray-700 px-2 py-2 safe-area-bottom">
        <div className="flex items-center justify-around max-w-lg mx-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all ${
              activeTab === 'dashboard'
                ? 'bg-[#08796B]/10 dark:bg-[#08796B]/20 text-[#08796B] dark:text-[#B2DFB8]'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            <div className="w-6 h-6 flex items-center justify-center">
              <LayoutDashboard className="w-6 h-6" />
            </div>
            <span className="text-xs">{t('dashboard')}</span>
          </button>

          <button
            onClick={() => setActiveTab('users')}
            className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all ${
              activeTab === 'users'
                ? 'bg-[#08796B]/10 dark:bg-[#08796B]/20 text-[#08796B] dark:text-[#B2DFB8]'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            <div className="w-6 h-6 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <span className="text-xs">{t('users')}</span>
          </button>

          <button
            onClick={() => setActiveTab('blocks')}
            className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all ${
              activeTab === 'blocks'
                ? 'bg-[#08796B]/10 dark:bg-[#08796B]/20 text-[#08796B] dark:text-[#B2DFB8]'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            <div className="w-6 h-6 flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <span className="text-xs">{t('blocks')}</span>
          </button>

          <button
            onClick={() => setActiveTab('logs')}
            className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all ${
              activeTab === 'logs'
                ? 'bg-[#08796B]/10 dark:bg-[#08796B]/20 text-[#08796B] dark:text-[#B2DFB8]'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            <div className="w-6 h-6 flex items-center justify-center">
              <FileText className="w-6 h-6" />
            </div>
            <span className="text-xs">Logs</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all ${
              activeTab === 'settings'
                ? 'bg-[#08796B]/10 dark:bg-[#08796B]/20 text-[#08796B] dark:text-[#B2DFB8]'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            <div className="w-6 h-6 flex items-center justify-center">
              <Settings className="w-6 h-6" />
            </div>
            <span className="text-xs">{t('settings')}</span>
          </button>
        </div>
      </div>

      {/* Add User Modal */}
      <Dialog open={showAddUserModal} onOpenChange={setShowAddUserModal}>
        <DialogContent className="bg-white dark:bg-[#2A2A2A] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[#263238] dark:text-white">Add New User</DialogTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">Create a new user account for the system</p>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Name Field */}
            <div>
              <Label htmlFor="name" className="text-sm font-medium text-[#263238] dark:text-white">
                Name
              </Label>
              <Input
                id="name"
                placeholder="Enter full name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600 focus:border-[#08796B] focus:ring-[#08796B]"
              />
            </div>

            {/* Username Field */}
            {/* Email Field */}
            <div>
              <Label htmlFor="email" className="text-sm font-medium text-[#263238] dark:text-white">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter email address"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600"
              />
            </div>

            {/* Role Field */}
            <div>
              <Label htmlFor="role" className="text-sm font-medium text-[#263238] dark:text-white">
                Role
              </Label>
              <Select value={formRole} onValueChange={setFormRole}>
                <SelectTrigger className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="hr">HR</SelectItem>
                  <SelectItem value="warden">Warden</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Password Field */}
            <div>
              <Label htmlFor="password" className="text-sm font-medium text-[#263238] dark:text-white">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter password"
                value={formPassword}
                onChange={(e) => setFormPassword(e.target.value)}
                className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                resetUserForm();
                setShowAddUserModal(false);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveUser}
              className="flex-1 bg-[#08796B] hover:bg-[#065D52] text-white"
            >
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={showEditUserModal} onOpenChange={setShowEditUserModal}>
        <DialogContent className="bg-white dark:bg-[#2A2A2A] border-[#E0E0E0] dark:border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-[#263238] dark:text-white">Edit User</DialogTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">Update user account details</p>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Name Field */}
            <div>
              <Label htmlFor="editUserName" className="text-sm font-medium text-[#263238] dark:text-white">
                Name
              </Label>
              <Input
                id="editUserName"
                placeholder="Enter full name"
                value={editFormName}
                onChange={(e) => setEditFormName(e.target.value)}
                className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600 focus:border-[#08796B] focus:ring-[#08796B]"
              />
            </div>

            {/* Email Field */}
            <div>
              <Label htmlFor="editUserEmail" className="text-sm font-medium text-[#263238] dark:text-white">
                Email
              </Label>
              <Input
                id="editUserEmail"
                type="email"
                placeholder="Enter email address"
                value={editFormEmail}
                onChange={(e) => setEditFormEmail(e.target.value)}
                className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600 focus:border-[#08796B] focus:ring-[#08796B]"
              />
            </div>

            {/* Role Field */}
            <div>
              <Label htmlFor="editUserRole" className="text-sm font-medium text-[#263238] dark:text-white">
                Role
              </Label>
              <Select value={editFormRole} onValueChange={setEditFormRole}>
                <SelectTrigger className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="hr">HR</SelectItem>
                  <SelectItem value="warden">Warden</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Phone Number Field */}
            <div>
              <Label htmlFor="editUserPhone" className="text-sm font-medium text-[#263238] dark:text-white flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#08796B]" />
                Phone Number
              </Label>
              <Input
                id="editUserPhone"
                type="tel"
                placeholder="Enter phone number"
                value={editFormPhoneNumber}
                onChange={(e) => setEditFormPhoneNumber(e.target.value)}
                className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600 focus:border-[#08796B] focus:ring-[#08796B]"
              />
            </div>

            {/* Position Field */}
            <div>
              <Label htmlFor="editUserPosition" className="text-sm font-medium text-[#263238] dark:text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#08796B]" />
                Position
              </Label>
              <Input
                id="editUserPosition"
                type="text"
                placeholder="Enter position/title"
                value={editFormPosition}
                onChange={(e) => setEditFormPosition(e.target.value)}
                className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600 focus:border-[#08796B] focus:ring-[#08796B]"
              />
            </div>

            {/* Password Change Section */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <Label className="text-sm font-medium text-[#263238] dark:text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#08796B]" />
                  Password Settings
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowPasswordFields(!showPasswordFields);
                    if (showPasswordFields) {
                      setEditFormPassword('');
                      setEditFormConfirmPassword('');
                    }
                  }}
                  className="text-xs"
                >
                  {showPasswordFields ? 'Cancel' : 'Change Password'}
                </Button>
              </div>
              
              {showPasswordFields && (
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="editUserPassword" className="text-sm font-medium text-[#263238] dark:text-white">
                      New Password
                    </Label>
                    <div className="relative mt-1">
                      <Input
                        id="editUserPassword"
                        type={showEditPassword ? "text" : "password"}
                        placeholder="Enter new password (min 6 characters)"
                        value={editFormPassword}
                        onChange={(e) => setEditFormPassword(e.target.value)}
                        className="pr-10 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600 focus:border-[#08796B] focus:ring-[#08796B]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEditPassword(!showEditPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2"
                      >
                        {showEditPassword ? (
                          <EyeOff className="w-4 h-4 text-gray-400" />
                        ) : (
                          <Eye className="w-4 h-4 text-gray-400" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="editUserConfirmPassword" className="text-sm font-medium text-[#263238] dark:text-white">
                      Confirm New Password
                    </Label>
                    <div className="relative mt-1">
                      <Input
                        id="editUserConfirmPassword"
                        type={showEditConfirmPassword ? "text" : "password"}
                        placeholder="Confirm new password"
                        value={editFormConfirmPassword}
                        onChange={(e) => setEditFormConfirmPassword(e.target.value)}
                        className="pr-10 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600 focus:border-[#08796B] focus:ring-[#08796B]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEditConfirmPassword(!showEditConfirmPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2"
                      >
                        {showEditConfirmPassword ? (
                          <EyeOff className="w-4 h-4 text-gray-400" />
                        ) : (
                          <Eye className="w-4 h-4 text-gray-400" />
                        )}
                      </button>
                    </div>
                  </div>
                  {editFormPassword && editFormConfirmPassword && editFormPassword !== editFormConfirmPassword && (
                    <p className="text-xs text-red-500">Passwords do not match</p>
                  )}
                  {editFormPassword && editFormPassword.length < 6 && (
                    <p className="text-xs text-red-500">Password must be at least 6 characters</p>
                  )}
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                    <p className="text-xs text-yellow-800 dark:text-yellow-200">
                      ⚠️ Changing password will require the user to sign in again with their new password.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                resetEditUserForm();
                setShowEditUserModal(false);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveEditUser}
              className="flex-1 bg-[#08796B] hover:bg-[#065D52] text-white"
            >
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Block Modal */}
      <Dialog open={showEditBlockModal} onOpenChange={setShowEditBlockModal}>
        <DialogContent className="max-w-md mx-auto bg-white dark:bg-[#2A2A2A] border-[#E0E0E0] dark:border-gray-700">
          <DialogHeader className="pb-4">
            <DialogTitle className="text-xl text-[#263238] dark:text-white">
              Edit Block
            </DialogTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Update hostel block information
            </p>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="blockName" className="text-sm text-[#263238] dark:text-white">
                Block Name
              </Label>
              <Input
                id="blockName"
                value={blockFormName}
                onChange={(e) => setBlockFormName(e.target.value)}
                placeholder="Enter block name"
                className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600"
              />
            </div>

            <div>
              <Label htmlFor="blockRooms" className="text-sm text-[#263238] dark:text-white">
                Number of Rooms
              </Label>
              <Input
                id="blockRooms"
                type="number"
                value={blockFormRooms}
                onChange={(e) => setBlockFormRooms(e.target.value)}
                placeholder="Enter number of rooms"
                className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600"
              />
            </div>

            <div>
              <Label htmlFor="blockWarden" className="text-sm text-[#263238] dark:text-white">
                Assigned Warden (Optional)
              </Label>
              <Select value={blockFormWarden} onValueChange={setBlockFormWarden}>
                <SelectTrigger className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600">
                  <SelectValue placeholder="Select warden" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                  {accounts
                    .filter(account => account.role === 'Warden' && account.status === 'active')
                    .map(warden => (
                      <SelectItem key={warden.id} value={warden.name}>
                        {warden.name}
                      </SelectItem>
                    ))
                  }
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                resetBlockForm();
                setShowEditBlockModal(false);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveBlock}
              className="flex-1 bg-[#08796B] hover:bg-[#065D52] text-white"
            >
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Block Modal */}
      <Dialog open={showAddBlockModal} onOpenChange={setShowAddBlockModal}>
        <DialogContent className="max-w-md mx-auto bg-white dark:bg-[#2A2A2A] border-[#E0E0E0] dark:border-gray-700">
          <DialogHeader className="pb-4">
            <DialogTitle className="text-xl text-[#263238] dark:text-white">
              Add New Block
            </DialogTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Create a new hostel block
            </p>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="addBlockName" className="text-sm text-[#263238] dark:text-white">
                Block Name
              </Label>
              <Input
                id="addBlockName"
                value={addBlockName}
                onChange={(e) => setAddBlockName(e.target.value)}
                placeholder="Enter block name"
                className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600"
              />
            </div>

            <div>
              <Label htmlFor="addBlockRooms" className="text-sm text-[#263238] dark:text-white">
                Number of Rooms
              </Label>
              <Input
                id="addBlockRooms"
                type="number"
                value={addBlockRooms}
                onChange={(e) => setAddBlockRooms(e.target.value)}
                placeholder="Enter number of rooms"
                className="mt-1 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-600"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                resetAddBlockForm();
                setShowAddBlockModal(false);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveNewBlock}
              className="flex-1 bg-[#08796B] hover:bg-[#065D52] text-white"
            >
              Add Block
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Assign Warden Modal */}
      <Dialog open={showAssignWardenModal} onOpenChange={setShowAssignWardenModal}>
        <DialogContent className="max-w-md mx-auto bg-white dark:bg-[#2A2A2A] border-[#E0E0E0] dark:border-gray-700">
          <DialogHeader className="pb-4">
            <DialogTitle className="text-xl text-[#263238] dark:text-white">
              Assign Warden
            </DialogTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {assigningBlockId && (
                <>Assign a warden to {blocks.find(b => b.id === assigningBlockId)?.name}</>
              )}
            </p>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="selectWarden" className="text-sm text-[#263238] dark:text-white">
                Select Warden
              </Label>
              <select
                id="selectWarden"
                value={selectedWarden}
                onChange={(e) => setSelectedWarden(e.target.value)}
                className="mt-1 w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-md text-sm text-[#263238] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#08796B] focus:border-[#08796B]"
              >
                <option value="">Choose a warden...</option>
                <option value="">Unassigned</option>
                {accounts
                  .filter(account => 
                    (account.role === 'warden' || account.role === 'Warden') && 
                    account.status === 'active'
                  )
                  .map(warden => (
                    <option key={warden.id} value={warden.name}>
                      {warden.name}
                    </option>
                  ))
                }
              </select>
            </div>

            {/* Current Assignment Info */}
            {assigningBlockId && (
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Current warden: {' '}
                  <span className="font-medium text-[#263238] dark:text-white">
                    {blocks.find(b => b.id === assigningBlockId)?.warden || 'Unassigned'}
                  </span>
                </p>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                resetAssignWardenForm();
                setShowAssignWardenModal(false);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveWardenAssignment}
              className="flex-1 bg-[#08796B] hover:bg-[#065D52] text-white"
            >
              Assign Warden
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}