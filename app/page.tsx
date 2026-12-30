import ExplainerVideo from '../components/ExplainerVideo';
import Home from '../components/HomePage';
import {getArticles,getPortfolio} from '../lib/cms';
import {getBlocks} from '../lib/blocks';
// Server wrapper: the home page reads the latest blog posts and portfolio from the admin.
export default async function Page(){const [articles,portfolio,blocks]=await Promise.all([getArticles(),getPortfolio(),getBlocks()]);return <Home articles={articles.slice(0,3)} portfolio={portfolio} content={blocks.home} video={<ExplainerVideo id="page-home"/>}/>}
