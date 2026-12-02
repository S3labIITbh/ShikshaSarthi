
import React from 'react';
import { Link } from 'react-router-dom';
import { tr } from '@/lib/tr';
import { useLanguage } from '@/hooks/useLanguage';

const Footer: React.FC = () => {
  useLanguage(); // re-render tr() text when the language is switched
  return (
    <footer className="bg-gray-50 border-t">
      <div className="edu-container py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="font-bold text-lg mb-4">{tr("ShikshaSarthi")}</h3>
            <p className="text-gray-600">
              {tr("A comprehensive learning platform for ShikshaSarthi exam preparation designed for government school students.")}</p>
          </div>
          
          <div>
            <h3 className="font-bold text-lg mb-4">{tr("Quick Links")}</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-edu-blue hover:underline">
                  {tr("Home")}</Link>
              </li>
              <li>
                <Link to="/about" className="text-edu-blue hover:underline">
                  {tr("About ShikshaSarthi")}</Link>
              </li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-bold text-lg mb-4">{tr("Contact")}</h3>
            <p className="text-gray-600">
              {tr("Email: support@nmmsprep.edu")}</p>
            <p className="text-gray-600 mt-2">
              {tr("Phone: +91 1234567890")}</p>
          </div>
        </div>
        
        <div className="border-t border-gray-200 mt-8 pt-6 text-center text-gray-600 text-sm">
          <p>© {new Date().getFullYear()} {tr(" ShikshaSarthi. All rights reserved.")}</p>
        </div>
      </div>
    </footer>
  );
};
// this is main heading
export default Footer;
