import Header from "@/components/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { useModels } from "@/hooks/useModels";
import { isSupabaseConfigured } from "@/lib/supabase";

const Models = () => {
  const { models, isLoading } = useModels(true);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="pt-24 pb-16">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6">
              Nos <span className="text-gradient bg-gradient-gold bg-clip-text text-transparent">Modèles</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Découvrez les talents de MONTERNA Agency.
            </p>
          </div>

          {!isSupabaseConfigured ? (
            <p className="text-center text-muted-foreground">
              Le catalogue des mannequins sera disponible après la configuration du service en ligne.
            </p>
          ) : isLoading ? (
            <p className="text-center text-muted-foreground">Chargement des mannequins...</p>
          ) : models.length === 0 ? (
            <p className="text-center text-muted-foreground">Aucun mannequin n'est actuellement publié.</p>
          ) : (
            <section>
              <h2 className="text-3xl font-bold text-foreground mb-8">Tous nos Modèles</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {models.map((model) => (
                  <Card key={model.id} className="group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-gold/30 transition-all duration-300">
                    <div className="relative overflow-hidden">
                      <img
                        src={model.headshot || "/placeholder.svg"}
                        alt={model.name}
                        className="w-full h-80 object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <CardContent className="p-5">
                      <h3 className="text-xl font-bold text-foreground mb-2">{model.name}</h3>
                      <Badge variant="secondary" className="mb-3">{model.category}</Badge>
                      <div className="space-y-2 text-sm text-muted-foreground">
                        <div className="flex items-center">
                          <MapPin className="w-4 h-4 mr-2" />
                          {model.city}
                        </div>
                        <div>
                          {model.height} cm
                          {model.bust && model.waist && model.hips
                            ? ` | ${model.bust}-${model.waist}-${model.hips}`
                            : ''}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          <div className="text-center mt-16 p-8 bg-gradient-to-r from-primary/10 to-gold/10 rounded-2xl border border-border/50">
            <h3 className="text-2xl font-bold text-foreground mb-4">Rejoignez notre Agence</h3>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              Vous avez le potentiel pour devenir notre prochain talent ? Soumettez votre candidature et rejoignez notre famille de modèles.
            </p>
            <Link to="/candidature">
              <Button variant="hero" size="lg">Postuler Maintenant</Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Models;
