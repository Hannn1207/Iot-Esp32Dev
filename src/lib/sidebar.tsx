import React from 'react';

interface SidebarContextValue {
  open: boolean;
  toggle: () => void;
}

export const SidebarContext = React.createContext<SidebarContextValue>({
  open: false,
  toggle: () => {},
});

export const useSidebar = () => React.useContext(SidebarContext);

export default SidebarContext;
