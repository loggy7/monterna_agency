import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { isSupabaseConfigured, ModelRow, supabase } from '@/lib/supabase';

type PublicModelRow = Pick<
  ModelRow,
  'id' | 'first_name' | 'last_name' | 'category' | 'city' | 'height' |
  'bust' | 'waist' | 'hips' | 'headshot_path' | 'created_at'
>;

export interface Model {
  id: string;
  name: string;
  category: string;
  status: 'active' | 'inactive';
  firstName: string;
  lastName: string;
  nickname?: string;
  birthDate: string;
  age: number;
  city: string;
  phone: string;
  email?: string;
  educationLevel?: string;
  height: number;
  weight?: number;
  eyeColor?: string;
  hairColor?: string;
  skinColor?: string;
  clothingSize?: string;
  shoeSize?: string;
  bust?: number;
  waist?: number;
  hips?: number;
  skills?: string;
  headshot?: string;
  fullBody?: string;
  headshotPath?: string;
  fullBodyPath?: string;
}

const mapModel = (row: ModelRow | PublicModelRow): Model => ({
  id: row.id,
  name: [row.first_name, row.last_name].filter(Boolean).join(' '),
  category: row.category,
  status: 'status' in row ? row.status : 'active',
  firstName: row.first_name,
  lastName: row.last_name,
  nickname: 'nickname' in row ? row.nickname || '' : '',
  birthDate: 'birth_date' in row ? row.birth_date || '' : '',
  age: 'age' in row ? row.age || 0 : 0,
  city: row.city,
  phone: 'phone' in row ? row.phone || '' : '',
  email: 'email' in row ? row.email || '' : '',
  educationLevel: 'education_level' in row ? row.education_level || '' : '',
  height: row.height || 0,
  weight: 'weight' in row ? row.weight || undefined : undefined,
  eyeColor: 'eye_color' in row ? row.eye_color || '' : '',
  hairColor: 'hair_color' in row ? row.hair_color || '' : '',
  skinColor: 'skin_color' in row ? row.skin_color || '' : '',
  clothingSize: 'clothing_size' in row ? row.clothing_size || '' : '',
  shoeSize: 'shoe_size' in row ? row.shoe_size || '' : '',
  bust: row.bust || undefined,
  waist: row.waist || undefined,
  hips: row.hips || undefined,
  skills: 'skills' in row ? row.skills || '' : '',
  headshotPath: row.headshot_path,
  fullBodyPath: 'full_body_path' in row ? row.full_body_path : undefined,
  headshot: row.headshot_path
    ? supabase?.storage.from('model-photos').getPublicUrl(row.headshot_path).data.publicUrl
    : undefined,
});

const toDatabaseModel = (model: Partial<Model>): Partial<ModelRow> => ({
  ...(model.firstName !== undefined && { first_name: model.firstName }),
  ...(model.lastName !== undefined && { last_name: model.lastName }),
  ...(model.nickname !== undefined && { nickname: model.nickname || null }),
  ...(model.birthDate !== undefined && { birth_date: model.birthDate }),
  ...(model.age !== undefined && { age: model.age }),
  ...(model.city !== undefined && { city: model.city }),
  ...(model.phone !== undefined && { phone: model.phone }),
  ...(model.email !== undefined && { email: model.email || null }),
  ...(model.educationLevel !== undefined && { education_level: model.educationLevel || null }),
  ...(model.category !== undefined && { category: model.category }),
  ...(model.height !== undefined && { height: model.height }),
  ...(model.weight !== undefined && { weight: model.weight ?? null }),
  ...(model.eyeColor !== undefined && { eye_color: model.eyeColor || null }),
  ...(model.hairColor !== undefined && { hair_color: model.hairColor || null }),
  ...(model.skinColor !== undefined && { skin_color: model.skinColor || null }),
  ...(model.clothingSize !== undefined && { clothing_size: model.clothingSize || null }),
  ...(model.shoeSize !== undefined && { shoe_size: model.shoeSize || null }),
  ...(model.bust !== undefined && { bust: model.bust ?? null }),
  ...(model.waist !== undefined && { waist: model.waist ?? null }),
  ...(model.hips !== undefined && { hips: model.hips ?? null }),
  ...(model.skills !== undefined && { skills: model.skills || null }),
  ...(model.status !== undefined && { status: model.status }),
});

const getImageExtension = (file: File) => {
  const extensions: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const extension = extensions[file.type];
  if (!extension) {
    throw new Error('Choisissez une image au format JPG, PNG ou WEBP.');
  }
  return extension;
};

export const useModels = (publicOnly = false, enabled = true) => {
  const { toast } = useToast();
  const [models, setModels] = useState<Model[]>([]);
  const [editingModel, setEditingModel] = useState<Model | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshModels = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      setModels([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const query = publicOnly
      ? supabase.from('public_models').select('*')
      : supabase.from('models').select('*');
    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      setIsLoading(false);
      toast({
        title: 'Impossible de charger les mannequins',
        description: error.message,
        variant: 'destructive',
      });
      return;
    }

    setModels((data || []).map(mapModel));
    setIsLoading(false);
  }, [publicOnly, toast]);

  useEffect(() => {
    if (enabled) void refreshModels();
  }, [refreshModels, enabled]);

  const addModel = async (modelData: Partial<Model>, headshot: File, fullBody: File) => {
    if (!supabase) throw new Error('La base de données en ligne n’est pas configurée.');

    const id = crypto.randomUUID();
    const headshotPath = `${id}/${crypto.randomUUID()}.${getImageExtension(headshot)}`;
    const fullBodyPath = `${id}/${crypto.randomUUID()}.${getImageExtension(fullBody)}`;

    const headshotUpload = await supabase.storage
      .from('model-photos')
      .upload(headshotPath, headshot, { contentType: headshot.type, upsert: false });
    if (headshotUpload.error) throw new Error(headshotUpload.error.message);

    const fullBodyUpload = await supabase.storage
      .from('model-private-photos')
      .upload(fullBodyPath, fullBody, { contentType: fullBody.type, upsert: false });
    if (fullBodyUpload.error) {
      const cleanup = await supabase.storage.from('model-photos').remove([headshotPath]);
      const cleanupMessage = cleanup.error ? ` Nettoyage impossible : ${cleanup.error.message}` : '';
      throw new Error(`${fullBodyUpload.error.message}.${cleanupMessage}`);
    }

    const { data, error } = await supabase
      .from('models')
      .insert({
        id,
        ...toDatabaseModel(modelData),
        status: 'active',
        headshot_path: headshotPath,
        full_body_path: fullBodyPath,
      })
      .select()
      .single();

    if (error) {
      const cleanup = await Promise.all([
        supabase.storage.from('model-photos').remove([headshotPath]),
        supabase.storage.from('model-private-photos').remove([fullBodyPath]),
      ]);
      const cleanupError = cleanup.find((result) => result.error)?.error;
      const cleanupMessage = cleanupError ? ` Nettoyage impossible : ${cleanupError.message}` : '';
      throw new Error(`${error.message}.${cleanupMessage}`);
    }

    const newModel = mapModel(data);
    setModels((current) => [newModel, ...current]);
    toast({ title: 'Mannequin ajouté', description: 'Les informations ont été enregistrées en ligne.' });
    return newModel;
  };

  const updateModel = async (id: string, updates: Partial<Model>) => {
    if (!supabase) throw new Error('La base de données en ligne n’est pas configurée.');

    const { data, error } = await supabase
      .from('models')
      .update(toDatabaseModel(updates))
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    const updatedModel = mapModel(data);
    setModels((current) => current.map((model) => model.id === id ? updatedModel : model));
    setEditingModel(null);
    toast({ title: 'Modification enregistrée' });
  };

  const deleteModel = async (id: string) => {
    if (!supabase) throw new Error('La base de données en ligne n’est pas configurée.');

    const model = models.find((item) => item.id === id);
    const { error } = await supabase.from('models').delete().eq('id', id);
    if (error) throw new Error(error.message);

    setModels((current) => current.filter((item) => item.id !== id));
    const removals = await Promise.all([
      model?.headshotPath && supabase.storage.from('model-photos').remove([model.headshotPath]),
      model?.fullBodyPath && supabase.storage.from('model-private-photos').remove([model.fullBodyPath]),
    ].filter(Boolean));
    const removalError = removals.find((result) => result?.error)?.error;

    toast({
      title: removalError ? 'Mannequin supprimé, nettoyage incomplet' : 'Mannequin supprimé',
      description: removalError?.message,
      variant: removalError ? 'destructive' : 'default',
    });
  };

  return {
    models,
    isLoading,
    refreshModels,
    editingModel,
    addModel,
    updateModel,
    deleteModel,
    startEditing: setEditingModel,
    cancelEditing: () => setEditingModel(null),
  };
};
