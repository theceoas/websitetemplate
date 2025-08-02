"use client";
import React, { useEffect, useState } from "react";
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';
import { Collection } from '@/types/product';

export default function Home() {
  const [featuredCollections, setFeaturedCollections] = useState<Collection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);

  // Clean render logging
  console.log('🏠 Homepage: Rendering', featuredCollections.length, 'collections, loading:', isLoading);

  // Fetch featured collections
  useEffect(() => {
    if (hasLoaded) {
      console.log('🏠 Homepage: Already loaded, skipping...');
      return;
    }
    
    let isMounted = true; // Prevent state updates if component unmounts
    
    const fetchFeaturedCollections = async () => {
      console.log('🏠 Homepage: Fetching featured collections...');
      const supabase = createClient();
      
      try {
        const { data, error } = await supabase
          .from('collections')
          .select(`
            id,
            name,
            slug,
            description,
            image_url,
            is_featured,
            is_active,
            sort_order,
            product_collections (count)
          `)
          .eq('is_featured', true)
          // .eq('is_active', true) // Temporarily disabled to show collections
          .order('sort_order', { ascending: true })
          .limit(3); // Limit to 3 collections for homepage

        console.log('🏠 Homepage: Successfully loaded', data?.length || 0, 'featured collections');

        if (!isMounted) {
          console.log('🏠 Homepage: Component unmounted, skipping state update');
          return;
        }

        if (error) {
          console.error('🏠 Homepage: Error fetching featured collections:', error);
          setFeaturedCollections([]);
        } else {
          console.log('🏠 Homepage: Setting featured collections:', data);
          setFeaturedCollections(data || []);
          setHasLoaded(true);
        }
      } catch (err) {
        console.error('🏠 Homepage: Fetch error:', err);
        if (isMounted) {
          setFeaturedCollections([]);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchFeaturedCollections();
    
    return () => {
      isMounted = false;
    };
  }, []);

  // Animation logic for fade-in
  useEffect(() => {
    const observer = new window.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("show");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -50px 0px" }
    );
    document.querySelectorAll('.fade-in').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Scroll to top button logic
  useEffect(() => {
    const btn = document.getElementById("scrollToTopBtn");
    const onScroll = () => {
      if (btn) btn.style.display = window.scrollY > 300 ? "block" : "none";
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <React.Fragment>
      <Navbar />
      
      {/* Scroll to Top Button */}
      <button
        id="scrollToTopBtn"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        style={{ display: "none" }}
        className="fixed bottom-8 right-8 z-50 bg-[#6A41A1] text-white p-3 rounded-full shadow-lg hover:bg-[#FFD84D] hover:text-[#6A41A1] transition-colors duration-300"
        aria-label="Scroll to top"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
        </svg>
      </button>

      {/* Hero Section with animated gradient bg */}
      <div className="pt-32 pb-20 px-6 bg-gradient-to-br from-[#f3e8ff] via-[#fffbe6] to-[#fff] fade-in">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-5xl font-bold text-center md:text-left fade-in">
              Discover <span className="animated-gradient-text">Modern Comfort</span> <br /> with Egyptian Quality
            </h1>
            <p className="text-xl text-[#4F4032] text-center md:text-left mt-6 fade-in">
              Shop premium Egyptian cotton bedding and home accessories, crafted for luxury and designed for your lifestyle. Sleep better, live brighter.
            </p>
            <div className="flex gap-4 justify-center md:justify-start mt-8 fade-in">
              <a href="#collections"
                 className="bg-[#6A41A1] text-white px-8 py-4 rounded-full font-medium hover:bg-[#FFD84D] hover:text-[#6A41A1] transition-colors duration-300 shadow-lg hover:scale-105">
                Shop Collections
              </a>
              <a href="#contact"
                 className="border-2 border-[#6A41A1] text-[#6A41A1] px-8 py-4 rounded-full font-medium hover:bg-[#6A41A1] hover:text-white transition-colors duration-300 shadow-lg hover:scale-105">
                Contact Us
              </a>
            </div>
            <div className="pt-4 text-center md:text-left fade-in">
              <span className="text-sm text-gray-500">Trusted by <span className="font-bold text-[#6A41A1]">2,000+ Homes</span> across Nigeria</span>
            </div>
          </div>
          <div className="flex justify-center md:justify-end fade-in">
            <img src="https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=80"
                 alt="Luxurious bedroom setup"
                 className="rounded-3xl shadow-2xl w-full max-w-md transition-transform duration-500 hover:scale-105" />
          </div>
        </div>
      </div>

      {/* Collections Section - Dynamic Featured Collections */}
      <section id="collections" className="py-20 px-6 bg-gray-50 fade-in">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold mb-12 text-center text-[#6A41A1] fade-in">Our Featured Collections</h2>
          
          {isLoading ? (
            <div className="grid md:grid-cols-3 gap-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-3xl p-6 shadow-lg animate-pulse">
                  <div className="w-full h-64 bg-gray-200 rounded-2xl mb-6"></div>
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded mb-4"></div>
                  <div className="flex justify-between items-center">
                    <div className="h-6 bg-gray-200 rounded w-20"></div>
                    <div className="h-4 bg-gray-200 rounded w-16"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : featuredCollections.length > 0 ? (
            <div className="space-y-8">
              <div className="grid md:grid-cols-3 gap-8">
                {featuredCollections.map((collection, index) => (
                  <div key={collection.id} className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2">
                    <div className="relative overflow-hidden">
                      {collection.image_url ? (
                        <img 
                          src={collection.image_url} 
                          alt={collection.name}
                          className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-64 bg-gradient-to-br from-[#6A41A1] via-[#8B5FBF] to-[#FFD84D] flex items-center justify-center">
                          <div className="text-center text-white">
                            <div className="text-2xl font-bold mb-2">{collection.name}</div>
                            <div className="text-sm opacity-90">Premium Collection</div>
                          </div>
                        </div>
                      )}
                      <div className="absolute top-4 right-4">
                        <span className="bg-[#FFD84D] text-[#6A41A1] px-3 py-1 rounded-full text-xs font-bold">
                          ✨ Featured
                        </span>
                      </div>
                    </div>
                    
                    <div className="p-6">
                      <h3 className="text-xl font-bold mb-3 text-[#4F4032] group-hover:text-[#6A41A1] transition-colors">
                        {collection.name}
                      </h3>
                      <p className="text-[#4F4032]/70 mb-6 text-sm line-clamp-3">
                        {collection.description || `Discover our ${collection.name.toLowerCase()} collection featuring premium products crafted with care and attention to detail.`}
                      </p>
                      
                      <div className="flex justify-between items-center">
                        <div className="flex items-center text-sm text-[#4F4032]/60">
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
                          </svg>
                          Collection
                        </div>
                        <a 
                          href={`/collections/${collection.slug}`} 
                          className="group/btn bg-[#6A41A1] text-white px-6 py-3 rounded-full font-medium hover:bg-[#FFD84D] hover:text-[#6A41A1] transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                        >
                          <span className="flex items-center">
                            Explore Collection
                            <svg className="w-4 h-4 ml-2 group-hover/btn:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6"/>
                            </svg>
                          </span>
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Show All Collections Button */}
              <div className="text-center fade-in">
                <a 
                  href="/collections"
                  className="group inline-flex items-center px-8 py-4 bg-gradient-to-r from-[#6A41A1] to-[#8B5FBF] text-white rounded-full font-medium hover:from-[#FFD84D] hover:to-[#FFE066] hover:text-[#6A41A1] transition-all duration-500 shadow-lg hover:shadow-2xl transform hover:scale-105"
                >
                  <svg className="w-5 h-5 mr-2 group-hover:rotate-12 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
                  </svg>
                  <span>Explore All Collections</span>
                  <svg className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </a>
                
                <p className="text-[#4F4032]/60 text-sm mt-3">
                  Discover our complete range of premium bedding collections
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Debug Panel */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
                <h3 className="text-yellow-800 font-semibold mb-4">🏠 Debug: No Featured Collections Found</h3>
                <p className="text-yellow-700 mb-4">
                  The homepage couldn't find any featured collections. Let's test the database connection:
                </p>
                <button
                  onClick={async () => {
                    console.log('🏠 Manual test: Starting...');
                    const supabase = createClient();
                    
                    // Test 1: Get all collections
                    const { data: allCollections, error: allError } = await supabase
                      .from('collections')
                      .select('*');
                    console.log('🏠 Manual test: All collections:', { data: allCollections, error: allError });
                    
                    // Test 2: Get only featured collections
                    const { data: featuredOnly, error: featuredError } = await supabase
                      .from('collections')
                      .select('*')
                      .eq('is_featured', true);
                    console.log('🏠 Manual test: Featured collections:', { data: featuredOnly, error: featuredError });
                    
                    // Test 3: Get featured + active collections
                    const { data: featuredActive, error: faError } = await supabase
                      .from('collections')
                      .select('*')
                      .eq('is_featured', true)
                      .eq('is_active', true);
                    console.log('🏠 Manual test: Featured + Active collections:', { data: featuredActive, error: faError });
                    
                    alert(`Manual test complete! Check console. Found ${allCollections?.length || 0} total, ${featuredOnly?.length || 0} featured, ${featuredActive?.length || 0} featured+active collections.`);
                  }}
                  className="bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700 transition-colors"
                >
                  🔍 Test Database Connection
                </button>
              </div>
              
              <div className="grid md:grid-cols-3 gap-8">
                {/* Default Collection 1 */}
                <div className="bg-white rounded-3xl p-6 hover-lift flex flex-col fade-in transition-transform duration-500 hover:scale-105 shadow-lg">
                  <img src="https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80"
                       alt="Cairo Nights Collection"
                       className="w-full h-64 object-cover rounded-2xl mb-6 transition-transform duration-500 hover:scale-105" />
                  <h3 className="text-xl font-semibold mb-2 text-[#4F4032]">Cairo Nights Collection</h3>
                  <p className="text-[#4F4032]/80 mb-4">Experience the elegance of Egyptian cotton with our signature duvet sets. Includes 2 pillowcases and a fitted sheet.</p>
                  <div className="flex justify-between items-center mt-auto">
                    <span className="text-2xl font-bold text-[#6A41A1]">₦35,000</span>
                    <a href="#contact" className="text-[#6A41A1] font-medium hover:text-[#FFD84D] transition-colors">Order Now →</a>
                  </div>
                </div>

                {/* Default Collection 2 */}
                <div className="bg-white rounded-3xl p-6 hover-lift flex flex-col fade-in transition-transform duration-500 hover:scale-105 shadow-lg">
                  <img src="https://images.unsplash.com/photo-1584100936595-c0654b55a2e6?auto=format&fit=crop&w=800&q=80"
                       alt="Royal Comfort Bundle"
                       className="w-full h-64 object-cover rounded-2xl mb-6 transition-transform duration-500 hover:scale-105" />
                  <h3 className="text-xl font-semibold mb-2 text-[#4F4032]">Royal Comfort Bundle</h3>
                  <p className="text-[#4F4032]/80 mb-4">Complete your bedroom with our luxury bundle: duvet, sheets, pillowcases, and decorative throw pillows.</p>
                  <div className="flex justify-between items-center mt-auto">
                    <span className="text-2xl font-bold text-[#6A41A1]">₦45,000</span>
                    <a href="#contact" className="text-[#6A41A1] font-medium hover:text-[#FFD84D] transition-colors">Order Now →</a>
                  </div>
                </div>

                {/* Default Collection 3 */}
                <div className="bg-white rounded-3xl p-6 hover-lift flex flex-col fade-in transition-transform duration-500 hover:scale-105 shadow-lg">
                  <img src="https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80"
                       alt="Accent Essentials"
                       className="w-full h-64 object-cover rounded-2xl mb-6 transition-transform duration-500 hover:scale-105" />
                  <h3 className="text-xl font-semibold mb-2 text-[#4F4032]">Accent Essentials</h3>
                  <p className="text-[#4F4032]/80 mb-4">Add a touch of style with our accent pillows and throws, perfect for any modern home.</p>
                  <div className="flex justify-between items-center mt-auto">
                    <span className="text-2xl font-bold text-[#6A41A1]">₦25,000</span>
                    <a href="#contact" className="text-[#6A41A1] font-medium hover:text-[#FFD84D] transition-colors">Order Now →</a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Experience Section - Animated */}
      <section id="experience" className="py-20 px-6 bg-white fade-in">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-[#6A41A1] mb-12 text-center fade-in">Why Choose Bedz&Buttunz?</h2>
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              {/* Feature 1 */}
              <div className="flex gap-4 items-start fade-in">
                <div className="bg-[#FFD84D] p-3 rounded-full">
                  <svg className="w-6 h-6 text-[#6A41A1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/>
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2 text-[#4F4032]">100% Egyptian Cotton</h3>
                  <p className="text-[#4F4032]/80">Our bedding is made from the finest Egyptian cotton for unmatched softness and durability.</p>
                </div>
              </div>
              {/* Feature 2 */}
              <div className="flex gap-4 items-start fade-in">
                <div className="bg-[#FFD84D] p-3 rounded-full">
                  <svg className="w-6 h-6 text-[#6A41A1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2 text-[#4F4032]">Modern Nigerian Designs</h3>
                  <p className="text-[#4F4032]/80">Bold, vibrant patterns inspired by Nigerian creativity to brighten your home.</p>
                </div>
              </div>
              {/* Feature 3 */}
              <div className="flex gap-4 items-start fade-in">
                <div className="bg-[#FFD84D] p-3 rounded-full">
                  <svg className="w-6 h-6 text-[#6A41A1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8 4-8-4V5l8 4 8-4v2z"/>
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2 text-[#4F4032]">Fast, Free Delivery</h3>
                  <p className="text-[#4F4032]/80">Enjoy free shipping on orders above ₦20,000 in Lagos. Quick, reliable delivery nationwide.</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 fade-in">
              <img src="https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80"
                   alt="Product showcase 1"
                   className="rounded-2xl shadow-lg transition-transform duration-500 hover:scale-105" />
              <img src="https://images.unsplash.com/photo-1584100936595-c0654b55a2e6?auto=format&fit=crop&w=800&q=80"
                   alt="Product showcase 2"
                   className="rounded-2xl shadow-lg mt-8 transition-transform duration-500 hover:scale-105" />
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section - Animated */}
      <section id="contact" className="py-20 px-6 bg-[#6A41A1] fade-in">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h2 className="text-4xl font-bold mb-8 fade-in">Ready to Transform Your Space?</h2>
          <p className="text-xl mb-12 text-white/90 fade-in">
            Have questions or want to place a custom order? Reach out to us on WhatsApp or Instagram, and our team will be happy to help you create your dream bedroom.
          </p>
          <div className="flex justify-center gap-6 fade-in">
            <a href="https://wa.me/2349012345678" target="_blank"
               className="bg-[#25D366] px-8 py-4 rounded-full font-medium flex items-center gap-2 hover:bg-white hover:text-[#25D366] transition-colors duration-300 shadow-lg hover:scale-105">
              <svg fill="currentColor" viewBox="0 0 24 24" className="w-6 h-6">
                <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM16.64 15.95C16.43 16.61 15.9 17.2 15.18 17.37C14.31 17.59 13.27 17.76 10.88 16.63C7.96 15.3 6.11 12.35 5.96 12.14C5.82 11.93 4.88 10.67 4.88 9.36C4.88 8.05 5.57 7.39 5.83 7.12C6.06 6.89 6.37 6.79 6.67 6.79C6.77 6.79 6.86 6.79 6.95 6.8C7.21 6.81 7.34 6.82 7.5 7.21C7.7 7.7 8.2 9.01 8.27 9.16C8.34 9.31 8.41 9.51 8.31 9.71C8.21 9.91 8.14 10.01 7.99 10.19C7.84 10.37 7.7 10.51 7.55 10.69C7.41 10.86 7.26 11.04 7.44 11.34C7.62 11.64 8.12 12.45 8.87 13.12C9.84 14 10.72 14.31 11.06 14.44C11.3 14.54 11.59 14.52 11.77 14.34C12 14.1 12.28 13.67 12.58 13.25C12.8 12.95 13.08 12.91 13.38 13.02C13.68 13.12 14.98 13.76 15.31 13.92C15.64 14.09 15.86 14.17 15.93 14.31C16 14.44 16 15.03 15.73 15.71L15.64 15.95H16.64Z" />
              </svg>
              WhatsApp
            </a>
            <a href="https://instagram.com/bedzbuttunz" target="_blank"
               className="bg-white text-[#6A41A1] px-8 py-4 rounded-full font-medium flex items-center gap-2 hover:bg-[#FFD84D] transition-colors duration-300 shadow-lg hover:scale-105">
              <svg fill="currentColor" viewBox="0 0 24 24" className="w-6 h-6">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 1.366.062 2.633.334 3.608 1.31.976.976 1.248 2.243 1.31 3.608.058 1.267.069 1.647.069 4.851s-.011 3.584-.069 4.85c-.062 1.366-.334 2.633-1.31 3.608-.976.976-2.243 1.248-3.608 1.31-1.267.058-1.647.069-4.85.069s-3.584-.011-4.851-.069c-1.366-.062-2.633-.334-3.608-1.31-.976-.976-1.248-2.243-1.31-3.608C2.175 15.647 2.163 15.267 2.163 12s.012-3.584.07-4.851c.062-1.366.334-2.633 1.31-3.608C4.519 2.497 5.786 2.225 7.151 2.163 8.418 2.105 8.798 2.163 12 2.163zM12 0C8.741 0 8.333.014 7.053.072 4.695.272 2.273 2.69 2.073 5.052.014 6.333 0 6.741 0 10c0 3.259.014 3.668.072 4.948.2 2.358 2.618 4.78 4.98 4.98C6.333 19.986 6.741 20 10 20c3.259 0 3.668-.014 4.948-.072 2.358-.2 4.78-2.618 4.98-4.98C19.986 13.667 20 13.259 20 10c0-3.259-.014-3.668-.072-4.948-.2-2.358-2.618-4.78-4.98-4.98C13.667.014 13.259 0 10 0zm2.5 5.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM10 6a4 4 0 100 8 4 4 0 000-8zm0 6.667a2.667 2.667 0 110-5.334 2.667 2.667 0 010 5.334z" />
              </svg>
              Instagram
            </a>
          </div>
        </div>
      </section>

      {/* Footer Section - Modernized */}
      <footer className="bg-gradient-to-r from-purple-100 to-yellow-50 py-12 fade-in">
        <div className="container mx-auto text-center">
          <div className="mb-8">
            <span className="text-2xl font-bold animated-gradient-text">Bedz&Buttunz</span>
          </div>
          <p className="text-[#4F4032] mb-6">Modern Comfort, Egyptian Quality</p>
          <div className="flex justify-center gap-6 text-[#4F4032]/80">
            <a href="mailto:hello@bedzbuttunz.com" className="hover:text-[#6A41A1] transition-colors">Email</a>
            <a href="/privacy" className="hover:text-[#6A41A1] transition-colors">Privacy Policy</a>
            <a href="/terms" className="hover:text-[#6A41A1] transition-colors">Terms of Service</a>
          </div>
          <p className="mt-8 text-sm text-[#4F4032]/70">
            &copy; 2024 Bedz&Buttunz. All rights reserved.
          </p>
        </div>
      </footer>
    </React.Fragment>
  );
}
