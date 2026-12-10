import { createBrowserRouter, Navigate, useLocation, useParams } from 'react-router-dom';
import MainLayout from '../layout/MainLayout.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import Users from '../pages/Users.jsx';
import Posts from '../pages/Posts.jsx';
import Reels from '../pages/Reels.jsx';
import Tweets from '../pages/Tweets.jsx';
import TweetDetails from '../pages/TweetDetails.jsx';
import Prompts from '../pages/Prompts.jsx';
import PromoteDetails from '../pages/PromoteDetails.jsx';
import Wallets from '../pages/Wallets.jsx';
import WalletDetails from '../pages/WalletDetails.jsx';
import Settings from '../pages/Settings.jsx';
import ProtectedLayout from '../layout/ProtectedLayout.jsx';
import Login from '../pages/Login.jsx';
import Logout from '../pages/Logout.jsx';
import PublicOnlyLayout from '../layout/PublicOnlyLayout.jsx';
import AdminCreate from '../pages/AdminCreate.jsx';
import Vendors from '../pages/Vendors.jsx';
import VendorDetails from '../pages/VendorDetails.jsx';
import PostDetails from '../pages/PostDetails.jsx';
import ReelDetails from '../pages/ReelDetails.jsx';
import UserDetails from '../pages/UserDetails.jsx';
import Ads from '../pages/Ads.jsx';
import AdDetails from '../pages/AdDetails.jsx';
import AdminDashboard from '../pages/AdminDashboard.jsx';
import AdminUsers from '../pages/AdminUsers.jsx';
import AdminPosts from '../pages/AdminPosts.jsx';
import AdminVendors from '../pages/AdminVendors.jsx';
import AdminAds from '../pages/AdminAds.jsx';
import Notifications from '../pages/Notifications.jsx';
import SalesOfficers from '../pages/SalesOfficers.jsx';
import SalesOfficerDetails from '../pages/SalesOfficerDetails.jsx';
import VendorPackages from '../pages/VendorPackages.jsx';
import Inquiries from '../pages/Inquiries.jsx';
import CustomerQueries from '../pages/CustomerQueries.jsx';
import CustomerQueriesDetails from '../pages/CustomerQueriesDetails.jsx';
import FAQ from '../pages/FAQ.jsx';
import Policies from '../pages/Policies.jsx';
import PolicyEditor from '../pages/PolicyEditor.jsx';
import GiftCards from '../pages/GiftCards.jsx'
import GiftCardCreate from '../pages/GiftCardCreate.jsx'
import GiftCardEdit from '../pages/GiftCardEdit.jsx'
import GiftCardView from '../pages/GiftCardView.jsx'
import GiftCardOrders from '../pages/GiftCardOrders.jsx'
import GiftCardOrderView from '../pages/GiftCardOrderView.jsx'
import GiftCardOrderProcess from '../pages/GiftCardOrderProcess.jsx';
import BugReports from '../pages/BugReports.jsx';
import BugReportDetail from '../pages/BugReportDetail.jsx';
import ContentReports from '../pages/ContentReports.jsx';
import ContentReportDetail from '../pages/ContentReportDetail.jsx';
import MarketplaceInfluencers from '../pages/MarketplaceInfluencers.jsx';
import MarketplaceProducts from '../pages/MarketplaceProducts.jsx';
import InfluencerProducts from '../pages/InfluencerProducts.jsx';
import MarketplaceProductDetail from '../pages/MarketplaceProductDetail.jsx';
import MarketplaceServices from '../pages/MarketplaceServices.jsx';
import MarketplaceServiceDetail from '../pages/MarketplaceServiceDetail.jsx';
import MarketplaceOrders from '../pages/MarketplaceOrders.jsx';
import MarketplaceOrderDetail from '../pages/MarketplaceOrderDetail.jsx';
import MarketplaceCategories from '../pages/MarketplaceCategories.jsx';
import MarketplaceTags from '../pages/MarketplaceTags.jsx';
import MarketplacePromoBanners from '../pages/MarketplacePromoBanners.jsx';
import MarketplaceHeroSlides from '../pages/MarketplaceHeroSlides.jsx';

// Backend notifications link admins to /admin/orders/...; the pages live under /marketplace.
const AdminOrdersRedirect = () => {
  const { id } = useParams();
  const { search } = useLocation();
  return <Navigate to={`/marketplace/orders${id ? `/${id}` : ''}${search}`} replace />;
};

export const router = createBrowserRouter([
  {
    path: '/',
    element: <ProtectedLayout><MainLayout /></ProtectedLayout>,
    children: [
      {
        path: '/',
        element: <Dashboard />
      },
      {
        path: '/dashboard',
        element: <Dashboard />
      },
      {
        path: '/users',
        element: <Users />
      },
      {
        path: '/users/create-admin',
        element: <AdminCreate />
      },
      {
        path: '/users/:id',
        element: <UserDetails />
      },
      {
        path: '/posts',
        element: <Posts forcedType="post" title="Moments" />
      },
      {
        path: '/posts/:id',
        element: <PostDetails />
      },
      {
        path: '/reels',
        element: <Reels />
      },
      {
        path: '/reels/:id',
        element: <ReelDetails />
      },
      {
        path: '/tweets',
        element: <Tweets />
      },
      {
        path: '/tweets/:id',
        element: <TweetDetails />
      },
      {
        path: '/promote',
        element: <Prompts />
      },
      {
        path: '/promote/:id',
        element: <PromoteDetails />
      },
      {
        path: '/prompts',
        element: <Prompts />
      },
      {
        path: '/ads',
        element: <Ads />
      },
      {
        path: '/ads/:id',
        element: <AdDetails />
      },
      {
        path: '/vendors',
        element: <Vendors />
      },
      {
        path: '/vendors/:id',
        element: <VendorDetails />
      },
      {
        // reports removed
      },
      {
        path: '/wallets',
        element: <Wallets />
      },
      {
        path: '/wallets/:id',
        element: <WalletDetails />
      },
      {
        path: '/settings',
        element: <Settings />
      }
      ,
      {
        path: '/admin/dashboard',
        element: <AdminDashboard />
      },
      {
        path: '/admin/users',
        element: <AdminUsers />
      },
      {
        path: '/admin/posts',
        element: <AdminPosts />
      },
      {
        path: '/admin/vendors',
        element: <AdminVendors />
      },
      {
        path: '/admin/products',
        element: <Navigate to="/admin/dashboard" replace />
      },
      {
        path: '/admin/ads',
        element: <AdminAds />
      },
      {
        path: '/notifications',
        element: <Notifications />
      },
      {
        path: '/sales',
        element: <SalesOfficers />
      },
      {
        path: '/sales/:id',
        element: <SalesOfficerDetails />
      },
      {
        path: '/vendor-packages',
        element: <VendorPackages />
      },
      {
        path: '/inquiries',
        element: <Inquiries />
      },
      {
        path: '/customer-queries',
        element: <CustomerQueries />
      },
      {
        path: '/customer-queries/:id',
        element: <CustomerQueriesDetails />
      },
      {
        path: '/faq',
        element: <FAQ />
      },
      {
        path: '/policies',
        element: <Policies />
      },
      {
        path: '/policies/:type',
        element: <PolicyEditor />
      },
      {
        path: '/gift-cards',
        element: <GiftCards />
      },
      {
        path: '/gift-cards/create',
        element: <GiftCardCreate />
      },
      {
        path: '/gift-cards/:id',
        element: <GiftCardView />
      },
      {
        path: '/gift-cards/:id/edit',
        element: <GiftCardEdit />
      },
      {
        path: '/gift-card-orders',
        element: <GiftCardOrders />
      },
      {
        path: '/gift-card-orders/:id',
        element: <GiftCardOrderView />
      },
      {
        path: '/gift-card-orders/:id/process',
        element: <GiftCardOrderProcess />
      },
      {
        path: '/reports/bugs',
        element: <BugReports />
      },
      {
        path: '/reports/bugs/:id',
        element: <BugReportDetail />
      },
      {
        path: '/reports/content',
        element: <ContentReports />
      },
      {
        path: '/reports/content/:id',
        element: <ContentReportDetail />
      },
      {
        path: '/marketplace',
        element: <Navigate to="/marketplace/influencers" replace />
      },
      {
        path: '/marketplace/influencers',
        element: <MarketplaceInfluencers />
      },
      {
        path: '/marketplace/influencers/:id/products',
        element: <InfluencerProducts />
      },
      {
        path: '/marketplace/products',
        element: <MarketplaceProducts />
      },
      {
        path: '/marketplace/products/:id',
        element: <MarketplaceProductDetail />
      },
      {
        path: '/marketplace/services',
        element: <MarketplaceServices />
      },
      {
        path: '/marketplace/services/:id',
        element: <MarketplaceServiceDetail />
      },
      {
        path: '/marketplace/orders',
        element: <MarketplaceOrders />
      },
      {
        path: '/marketplace/orders/:id',
        element: <MarketplaceOrderDetail />
      },
      {
        path: '/marketplace/categories',
        element: <MarketplaceCategories />
      },
      {
        path: '/marketplace/tags',
        element: <MarketplaceTags />
      },
      {
        path: '/marketplace/banners',
        element: <MarketplacePromoBanners />
      },
      {
        path: '/marketplace/hero-slides',
        element: <MarketplaceHeroSlides />
      },
      {
        path: '/admin/orders',
        element: <AdminOrdersRedirect />
      },
      {
        path: '/admin/orders/:id',
        element: <AdminOrdersRedirect />
      },
    ]
  },
  {
    path: '/login',
    element: <PublicOnlyLayout><Login /></PublicOnlyLayout>
  },
  {
    path: '/logout',
    element: <Logout />
  }
]);

export default router;