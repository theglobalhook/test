import AdminConsole from "../AdminConsole";
const allowed=["products","categories","occasions","orders","customDesigns","reviews","overallRatings","enquiries","newsletter","coupons","analytics","settings","payment"];
export default async function Page({params}:{params:Promise<{section:string}>}){const {section}=await params;return <AdminConsole section={section==="payment"?"settings":allowed.includes(section)?section:"overview"}/>}
