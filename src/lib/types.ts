export type User = {
  id: string;
  email: string;
  name: string;
  avatar: string;
  role: 'user' | 'admin';
};

export type Plan = {
  _id: string;
  name: string;
  type: 'standard' | 'premium';
  provider: 'Azure' | 'DigitalOcean';
  cpu: number;
  ram: number;
  storage: number;
  price: number;
  currency?: string;
  features: string[];
};

export type ServerStatus =
  | 'Pending'
  | 'Payment Received'
  | 'Processing'
  | 'Creating Server'
  | 'Installing'
  | 'Deploying'
  | 'Almost Ready'
  | 'ACTIVE'
  | 'Complete'
  | 'Expired'
  | 'Cancelled';

export type HostedServer = {
  _id: string;
  serverName: string;
  edition: 'Java' | 'Bedrock';
  version: string;
  difficulty: 'Peaceful' | 'Easy' | 'Normal' | 'Hard';
  hardcore?: boolean;
  maxPlayers: number;
  viewDistance: number;
  simulationDistance: number;
  onlineMode: boolean;
  wantsWorldByEndOfPlan?: boolean;
  accountClosureIntent?: 'none' | 'delete' | 'donate';
  region: string;
  provider: 'Azure' | 'DigitalOcean';
  status: ServerStatus;
  progress: number;
  serverIP?: string;
  port?: number;
  panelURL?: string;
  username?: string;
  paymentDate?: string;
  expiryDate?: string;
  createdAt: string;
  planId?: Plan;
  orderId?: string;
};

export type Latecomer = {
  _id: string;
  email: string;
  createdAt: string;
};

export type Payment = {
  _id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed';
  paidAt: string;
  lemonOrderId: string;
  orderId?: {
    _id: string;
    planId?: {
      _id: string;
      name: string;
    };
  };
};

export type CouponPoster = {
  _id?: string;
  imageData: string;
  fileName?: string;
  updatedAt?: string;
};
