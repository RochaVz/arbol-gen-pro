const sidebarItems: SidebarItem[] = [
    { id: '/', label: 'Inicio', icon: <Home className="w-5 h-5" />, active: currentPath === '/', onClick: () => navigate('/') },
    { id: '/tree', label: 'Árbol Genealógico', icon: <TreePine className="w-5 h-5" />, active: currentPath === '/tree', onClick: () => navigate('/tree') },
    { id: '/family', label: 'Familia', icon: <Users className="w-5 h-5" />, active: currentPath === '/family', onClick: () => navigate('/family') },
    { id: '/gallery', label: 'Fotos', icon: <ImageIcon className="w-5 h-5" />, active: currentPath === '/gallery', onClick: () => navigate('/gallery') },