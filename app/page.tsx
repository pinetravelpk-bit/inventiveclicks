import Home from '../components/HomePage';
import {getArticles,getPortfolio} from '../lib/cms';
// Server wrapper: the home page reads the latest blog posts and portfolio from the admin.
export default async function Page(){const [articles,portfolio]=await Promise.all([getArticles(),getPortfolio()]);return <Home articles={articles.slice(0,3)} portfolio={portfolio}/>}
